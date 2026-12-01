-- The built-in config of Inlay
--
-- It travels inside the app (Inlay.app/Contents/Resources/builtin-config.lua) and it is the base of
-- your config: your inlay.lua goes over it, and only says what is yours. Don't edit this file; set
-- in your inlay.lua what you want different. A table of yours is merged with the one of here key by
-- key, a value or a list of yours replaces the one of here, your key bindings go over the ones of
-- here with the same keys, and your window rules go first.
--     inlay config --show [<key>]       the config in use, and where each value comes from
--     inlay config --file builtin-config   this file
--     inlay config --explain [<key>]    what a key or a function does, its values and its default
--
-- It is made of calls, like your inlay.lua: inlay.config, inlay.workspace, inlay.bind,
-- inlay.window_rule…
--
-- Sections
--    1  General                 6  Menu bar
--    2  Callbacks               7  Borders
--    3  Workspaces & monitors   8  Programs
--    4  Layout                  9  Key bindings
--    5  Animations             10  Window rules

-- ━━ 1 · General ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

inlay.config({
  start_at_login     = true,
  auto_reload_config = true,    -- reload when one of the files of the config is saved

  -- The look of the borders and of the menu bar comes from the theme: 'material' without the key
  -- 'theme' (see the inlay.lua of a new install)

  -- Commands that run after Inlay starts
  after_startup_command = {},

  -- Show again the apps hidden with cmd-h, if you hit it by accident
  automatically_unhide_macos_hidden_apps = false,

  -- Normalizations: a container with one child is flattened, and a container in another one takes
  -- the opposite orientation
  enable_normalization_flatten_containers                      = true,
  enable_normalization_opposite_orientation_for_nested_containers = true,

  -- tiles · horizontal | vertical | auto (by the shape of the monitor)
  default_root_container_layout      = 'tiles',
  default_root_container_orientation = 'horizontal',
})

-- ━━ 2 · Callbacks ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- The mouse follows the focus. To turn it off: inlay.config({ on_focus_changed = {} }), and the same
-- for on_focused_monitor_changed
inlay.on('monitor_changed', 'move-mouse monitor-lazy-center')
inlay.on('focus_changed', 'move-mouse window-lazy-center')

-- inlay.on('mode_changed', <commands>): commands that run when the binding mode changes.
-- inlay.on('workspace_changed', { <program>, <arguments>… }): a program that runs when the focused
-- workspace changes. For example:
--     inlay.on('workspace_changed', { '/bin/bash', '-c', 'echo $INLAY_FOCUSED_WORKSPACE >> /tmp/ws' })

-- ━━ 3 · Workspaces & monitors ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- 7 workspaces without apps: put your own, with your apps, in 'workspaces' of your inlay.lua (yours
-- replace these). Inlay makes from the list the persistent workspaces, the monitor of each one, two
-- key bindings for each one (workspace_keys) and a window rule for each app.
--
-- The key of each workspace is its number:
--   cmd-alt-<key> goes to the workspace, cmd-alt-shift-<key> moves the window there.
--
-- Monitors by role, not by name: the same rules hold whatever display is plugged in.
-- 'secondary' only matches with exactly two displays, hence the 'main' fallback for 6.
-- The main display is set in System Settings › Displays. Without monitor: 'main'.
inlay.workspace({ id = '1', key = '1' })
inlay.workspace({ id = '2', key = '2' })
inlay.workspace({ id = '3', key = '3' })
inlay.workspace({ id = '4', key = '4' })
inlay.workspace({ id = '5', key = '5' })
inlay.workspace({ id = '6', key = '6', monitor = { 'secondary', 'main' } })
inlay.workspace({ id = '7', key = '7' })

inlay.config({
  -- The modifiers of the key bindings of each workspace: go to it, and move the window there
  workspace_keys = { focus = 'cmd-alt', move = 'cmd-alt-shift' },
})

-- ━━ 4 · Layout ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

inlay.config({
  -- In points. The borders are drawn in the gaps: keep a gap at least twice borders.width,
  -- or the borders of two neighbor windows overlap
  gaps = {
    inner = { horizontal = 8, vertical = 8 },
    outer = { left = 8, right = 8, top = 8, bottom = 8 },
  },

  tiling = {
    new_window_placement = 'dwindle',    -- dwindle | after-focused (i3 style)
    split_target        = 'focused',    -- the window a new one splits: focused | cursor
    split_ratio         = 0.5,          -- what the split window keeps: 0.1 … 0.9
    startup_layout      = 'dwindle',    -- the windows open at startup: grid | row | dwindle
    min_window_size      = 100,          -- points left by resizing: 20 … 500
  },

  focus_follows_mouse = { enabled = false },
})

-- ━━ 5 · Animations ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Curves: quint | expo | quick | ease-out | linear | ease | ease-in-out | snappy | overshot,
-- or one of animations.curves. A strong ease-out hides the frames that other apps skip;
-- a curve that overshoots makes them lay out again
inlay.animation({
  leaf            = 'global',
  enabled         = true,
  duration        = 160,             -- ms: 0 … 500
  curve           = 'quint',
  workspace_switch = 'horizontal',    -- horizontal | vertical | auto | off
})

-- Per kind of animation; without them, curve and duration above
inlay.animation({ leaf = 'open',       curve = 'quint', duration = 200 })
inlay.animation({ leaf = 'move',       curve = 'quint', duration = 160 })
inlay.animation({ leaf = 'fullscreen', curve = 'expo',  duration = 220 })
inlay.animation({ leaf = 'workspace',  curve = 'expo',  duration = 140 })    -- workspace_switch = 'off' if it stutters

-- Curves of your own: inlay.curve('bounce', { 0.34, 1.56, 0.64, 1 })

-- ━━ 6 · Menu bar ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

inlay.config({
  menu_bar = {
    enabled            = true,
    -- pills | chips | hypr | minimal | dots
    theme              = 'hypr',
    dim_empty_workspaces = true,
    show_mode           = true,     -- the initial of the binding mode on the focused workspace
    per_monitor         = false,    -- group the workspaces by monitor
    -- The colors and system_colors come from the theme (section 1)
  },
})

-- ━━ 7 · Borders ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- The colors and the glow come from the theme (section 1)
inlay.config({
  borders = {
    enabled       = true,
    width         = 2,                -- points: 1 … 20
    corner_radius  = 16,               -- points: 0 … 40
    square_corners = false,            -- fill the rounded corners of the windows

    -- A window alone in its workspace, or in fullscreen: a thin border and a small gap.
    -- enabled = false: it fills the screen without a border
    single_window = {
      enabled = true,
      width   = 2,                    -- points: 1 … 20
      gap     = 2,                    -- points: 0 … 40, never less than width
      -- The border of the window in fullscreen: without it, width. The gap grows with it
      -- fullscreen_width = 4,         -- points: 1 … 20
    },
  },
})

-- ━━ 8 · Programs ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- The environment of exec-and-forget and exec_on_workspace_change
inlay.config({ exec = { inherit_env_vars = true } })
-- ${NAME} is replaced by the value of the variable
inlay.env('PATH', '/opt/homebrew/bin:/opt/homebrew/sbin:${PATH}')

-- ━━ 9 · Key bindings ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

--   cmd-alt + number         go to a workspace        (made from section 3)
--   cmd-alt-shift + number   move the window there    (the same)
--   cmd-alt + key            an action; shift is added only when cmd-alt collides with another app
--   arrows: cmd-alt focus · cmd-alt-shift move
--   service mode: arrows swap · shift-arrows join
--   resize mode: arrows up/down or = / - resize · r reset · esc leave

-- The layout the names of the keys refer to: qwerty | dvorak | colemak
inlay.config({
  key_mapping = {
    preset = 'qwerty',
    key_notation_to_key_code = {},    -- names of your own, e.g. { unicorn = 'q' }
  },
})

-- ── Actions
inlay.bind('cmd-alt-enter',       'fullscreen')
inlay.bind('cmd-alt-e',           'balance-sizes')                                -- [e]qualize
inlay.bind('cmd-alt-g',           'arrange-workspace grid')                       -- [g]rid
inlay.bind('cmd-alt-shift-d',     'arrange-workspace dwindle')                    -- [d]windle; cmd-alt-d = macOS Dock
inlay.bind('cmd-alt-shift-w',     'arrange-workspace row')                        -- [w]ide row; cmd-alt-w = close all windows in Finder
inlay.bind('cmd-alt-shift-f',     { 'fullscreen off', 'layout floating tiling' }) -- [f]loating ⇄ tiling; cmd-alt-f = Replace in VS Code/Zed
inlay.bind('cmd-alt-shift-r',     'mode resize')                                  -- [r]esize mode; cmd-alt-r = regex toggle in VS Code/Zed
inlay.bind('cmd-alt-shift-s',     'mode service')                                 -- [s]ervice mode; cmd-alt-s = Save All in VS Code

-- ── Arrows. Move: the window leaves its column or row
for _, direction in ipairs({ 'left', 'down', 'up', 'right' }) do
  inlay.bind('cmd-alt-' .. direction,       'focus ' .. direction)
  inlay.bind('cmd-alt-shift-' .. direction, 'move ' .. direction)
end

-- ── Service mode. Swap: the layout keeps its shape. Join: the window goes into its neighbour
local service = { mode = 'service' }
inlay.bind('esc',             { 'reload-config', 'mode main' }, service)
inlay.bind('cmd-alt-shift-s', 'mode main', service)                                -- leave (toggle)
inlay.bind('r',               { 'flatten-workspace-tree', 'mode main' }, service)  -- reset the layout
inlay.bind('f',               { 'layout floating tiling', 'mode main' }, service)  -- rescue a "popup"
-- Every window back to the workspace of its app (after waking up with an external display).
-- It runs every rule: windows moved or floated on purpose go back too
inlay.bind('w',               { 'run-callback on_window_detected --for-every-window', 'mode main' }, service)
for _, direction in ipairs({ 'left', 'down', 'up', 'right' }) do
  inlay.bind(direction,             'swap ' .. direction, service)
  inlay.bind('shift-' .. direction, { 'join-with ' .. direction, 'mode main' }, service)
end

-- ── Resize mode
local resize = { mode = 'resize' }
inlay.bind('esc',             { 'reload-config', 'mode main' }, resize)
inlay.bind('cmd-alt-shift-r', 'mode main', resize)                                 -- leave (toggle)
inlay.bind('r',               { 'flatten-workspace-tree', 'mode main' }, resize)   -- reset the layout
inlay.bind('up',              'resize smart +50', resize)
inlay.bind('equal',           'resize smart +50', resize)
inlay.bind('down',            'resize smart -50', resize)
inlay.bind('minus',           'resize smart -50', resize)

-- ━━ 10 · Window rules ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- They run for every new window and for the ones open at startup. The first rule that matches
-- is the only one that runs, so the order matters:
--   a. File dialogs float
--   b. The apps of the workspaces go to theirs (made from 'workspaces': the item 'workspaces')
--   c. The apps of macOS that are quick or occasional, and settings windows, float
--   d. Everything else floats where it opens (cmd-alt-shift-f tiles it)
-- 'layout tiling' first: some apps (Zen, Teams) look like popups while they restore their windows.

-- ── a · File dialogs
-- The whole title, in English and Spanish: a document that only starts with "Open" still tiles
inlay.window_rule({
  match = { window_title_regex_substring = [[(?i)^(open|open file|open folder|open file or folder|open workspace from file|add folder to workspace|save|save as|save workspace|choose|select|abrir|abrir archivo|abrir carpeta|guardar|guardar como|elegir|seleccionar)( ?…|\.\.\.)?$]] },
  run = { 'layout floating' },
})

-- ── b · The apps of the workspaces: their rules take the place of this item
inlay.window_rule('workspaces')

-- ── c · Floating apps of macOS
-- Quick, fixed-size or occasional windows: no workspace, and the tiling around them stays.
-- The apps of others that you want floating go in the window rules of your inlay.lua
for _, app in ipairs({
  'com.apple.finder',                       -- Finder
  'com.apple.systempreferences',            -- System Settings
  'com.apple.SystemProfiler',               -- System Information
  'com.apple.ActivityMonitor',              -- Activity Monitor
  'com.apple.Stickies',                     -- Stickies
  'com.apple.calculator',                   -- Calculator
  'com.apple.Preview',                      -- Preview
  'com.apple.DiskUtility',                  -- Disk Utility
  'com.apple.QuickTimePlayerX',             -- QuickTime Player
  'com.apple.archiveutility',               -- Archive Utility
}) do
  inlay.window_rule({ match = { app_id = app }, run = { 'layout floating' } })
end

-- The settings windows of any other app, by title
inlay.window_rule({ match = { window_title_regex_substring = '(?i)(settings|preferences)' }, run = { 'layout floating' } })

-- ── d · Everything else
-- Must be the last rule. A tiling window of an app without a rule floats where it opens.
-- Dialogs already float and popups never get here. Your rules go before it: a rule of yours
-- for an app is the way to tile it
inlay.window_rule({ match = 'test %{window-layout} ~= _tiles', run = 'layout floating' })

