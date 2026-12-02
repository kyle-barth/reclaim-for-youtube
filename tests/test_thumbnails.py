"""E2E tests for frame thumbnails.

The fixture browser has no outside network (see conftest), so every frame from i.ytimg.com fails
to load, quickly and deterministically. That exercises the whole fallback chain:
hq720_1 -> hq1 -> the original thumbnail. Successful frame loads are covered by the live suite.
"""
from __future__ import annotations

import time

import pytest

FRAME = "https://i.ytimg.com/vi/{id}/{name}.jpg"


def log(b, name: str):
    return b.js("return window.__log[arguments[0]] || null", name)


def attr(b, name: str, attribute: str):
    return b.js("return document.querySelector(`[data-test=\"${arguments[0]}\"]`).getAttribute(arguments[1])", name, attribute)


def src(b, name: str) -> str:
    return attr(b, name, "src")


def open_thumbs(b):
    b.open("/?fx=thumbs", settle=1.0)


def settled(b, name: str) -> bool:
    return attr(b, name, "data-rfy-thumb-step") == "failed"


@pytest.mark.parametrize(
    "name, vid, chain",
    [
        ("t-hd", "AAAAAAAAAA1", ["hq720_1", "hq1"]),   # HD thumbnail: HD frame first, then hq1
        ("t-sd", "BBBBBBBBBB2", ["hq1"]),
        ("t-custom", "CCCCCCCCCC3", ["hq1"]),           # YouTube's A/B-test thumbnail variants too
        ("t-webp", "DDDDDDDDDD4", ["hq1"]),
    ],
)
def test_swaps_to_frames_then_falls_back_to_original(browser, name, vid, chain):
    open_thumbs(browser)
    browser.wait_for(lambda: settled(browser, name), message=f"{name} fallback finished")
    entries = log(browser, name)
    original = entries[0]
    assert "i.ytimg.com" in original and vid in original
    assert entries == [original] + [FRAME.format(id=vid, name=n) for n in chain] + [original]
    assert src(browser, name) == original, "no frame exists: the original thumbnail comes back"


@pytest.mark.parametrize("name", ["t-shorts", "t-live", "t-chapter", "t-avatar", "t-player"])
def test_leaves_other_images_alone(browser, name):
    open_thumbs(browser)
    time.sleep(0.5)
    assert log(browser, name) is None, f"{name} must never be touched"
    assert attr(browser, name, "data-rfy-thumb-orig") is None


def test_lazy_src_is_swapped_when_it_arrives(browser):
    open_thumbs(browser)
    browser.js("document.querySelector('[data-test=\"t-lazy\"]').setAttribute('src', 'https://i.ytimg.com/vi/KKKKKKKKKK1/hqdefault.jpg?sqp=q')")
    browser.wait_for(lambda: settled(browser, "t-lazy"), message="lazy image handled")
    assert FRAME.format(id="KKKKKKKKKK1", name="hq1") in log(browser, "t-lazy")


def test_recycled_tile_gets_a_new_frame(browser):
    open_thumbs(browser)
    browser.wait_for(lambda: settled(browser, "t-sd"), message="first video settled")
    browser.js("document.querySelector('[data-test=\"t-sd\"]').setAttribute('src', 'https://i.ytimg.com/vi/LLLLLLLLLL2/hqdefault.jpg')")
    browser.wait_for(lambda: FRAME.format(id="LLLLLLLLLL2", name="hq1") in log(browser, "t-sd"),
                     message="new video swapped")


def test_stops_arguing_when_youtube_fights_back(browser):
    open_thumbs(browser)
    time.sleep(1.5)
    frames_tried = [e for e in log(browser, "t-fight") if "/hq1.jpg" in e]
    assert 1 <= len(frames_tried) <= 4, f"bounded swaps, got {len(frames_tried)}"
    assert src(browser, "t-fight").endswith("/hqdefault.jpg")


def test_switching_off_restores_the_original_and_back_on_swaps_again(browser):
    open_thumbs(browser)
    frame = FRAME.format(id="JJJJJJJJJJ0", name="hq720_1")
    browser.wait_for(lambda: src(browser, "t-offscreen") == frame, message="offscreen tile shows a frame")
    original = attr(browser, "t-offscreen", "data-rfy-thumb-orig")
    browser.set_settings(frameThumbnails=False)
    browser.wait_for(lambda: src(browser, "t-offscreen") == original, message="restored exactly")
    assert attr(browser, "t-offscreen", "data-rfy-thumb-orig") is None
    browser.set_settings(frameThumbnails=True)
    browser.wait_for(lambda: src(browser, "t-offscreen") == frame, message="frame again")


def test_master_switch_off_restores(browser):
    open_thumbs(browser)
    frame = FRAME.format(id="JJJJJJJJJJ0", name="hq720_1")
    browser.wait_for(lambda: src(browser, "t-offscreen") == frame, message="frame shown")
    browser.set_settings(enabled=False)
    browser.wait_for(lambda: src(browser, "t-offscreen").endswith("/hq720.jpg?sqp=z"), message="restored")


def test_feature_off_touches_nothing(browser):
    browser.set_settings(frameThumbnails=False)
    open_thumbs(browser)
    time.sleep(1)
    for name in ["t-hd", "t-sd", "t-custom", "t-webp", "t-offscreen"]:
        assert log(browser, name) is None, name
