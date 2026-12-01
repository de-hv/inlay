# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

The website: static HTML and CSS, generated from README.md by a small Node script, without a framework. Deployed with GitHub Pages (confirmed). The app itself is native Swift.

## Users

Two audiences with the same weight (confirmed): Mac users who have never used a tiling window manager and need a guided path, and people who come from AeroSpace, yabai or Hyprland and look up shortcuts and config keys.

## Product Purpose

Inlay tiles the windows of macOS, draws their borders and shows the workspaces in the menu bar, with a single Lua config. The app has no settings interface for now, so the README and the website are its manual (confirmed).

## Positioning

One native app and one config where there used to be three programs: the window manager, the borders and the workspaces of the menu bar. A fork of AeroSpace that builds without Xcode.

## Capabilities and Constraints

- README.md is the single source of the manual: the website is generated from it, never written twice (confirmed).
- The home page of the website is the entrance to the manual, not a product landing (confirmed).
- Apple Silicon, macOS 14 or later. The interface and the docs are in English.

## Evidence on Hand

- docs/images: real renders, real CLI output and illustrations (README says which is which); Support/AppIcon.icns.
- No testimonials, user counts or benchmarks exist: never invent them.

## Product Principles

- Find the shortcut or the key in seconds; learn the concept in minutes.
- Say what really happens, limits included.
- One source for each fact.
