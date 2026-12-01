@testable import AppBundle
import Common
import CryptoKit
import Foundation
import Testing

extension InlayTests {
    /// The configs that ship with Inlay, and the commented example of the design documentation
    /// (Tests/InlayTests/fixtures/inlay-example.lua), must load with the real parser without errors or warnings
    @Suite @MainActor struct ShippedConfigsTest {
        init() { setUpWorkspacesForTests() }

        /// The file runs with the modules of its folder. overBuiltIn: as a config of the user, over the built-in one
        private func parse(_ relativePath: String, overBuiltIn: Bool = false) throws -> (config: Config, errors: [String], warnings: [String]) {
            let lua = LuaConfigLoader.load(file: projectRoot.appending(path: relativePath))
            let result = overBuiltIn ? parseConfigOverBuiltIn(lua) : parseConfig(lua)
            return (result.config, result.strErrors, result.strWarnings)
        }

        /// inlay.lua, at the root of the repo: the config of a new install, that install.sh copies. It is short: the
        /// built-in config has the rest, and over it, it gives the same config
        @Test func testConfigOfANewInstall() throws {
            let result = try parse("inlay.lua", overBuiltIn: true)
            assertEquals(result.errors, [])
            assertEquals(result.warnings, [])
            assertEquals(result.config.persistentWorkspaces, defaultConfig.persistentWorkspaces)
            assertEquals(result.config.borders, defaultConfig.borders)
            assertEquals(result.config.menuBar, defaultConfig.menuBar)
            let text = try String(contentsOf: projectRoot.appending(path: "inlay.lua"), encoding: .utf8)
            assertTrue(text.split(separator: "\n").count < 40)
            assertTrue(text.contains("inlay.theme('material')"))
            assertEquals(defaultConfigUrl.lastPathComponent, "inlay.lua")
            assertEquals(try String(contentsOf: defaultConfigUrl, encoding: .utf8), text)
        }

        /// builtin-config.lua, at the root of the repo: the base of every config, and the config without one
        @Test func testBuiltInConfig() throws {
            let result = try parse("builtin-config.lua")
            assertEquals(result.errors, [])
            assertEquals(result.warnings, [])
            // The tables of Inlay are spelled out: the defaults of the code, but for the look of the author's setup
            var tiling = TilingConfig()
            tiling.startupLayout = .dwindle
            assertEquals(result.config.tiling, tiling)
            let menuBar = result.config.menuBar
            assertEquals(menuBar.theme, .hypr)
            assertEquals([menuBar.colors.focused, menuBar.colors.occupied, menuBar.colors.empty, menuBar.colors.accent].map { "\($0)" }, ["#B59DF7", "#CAC4D0", "#938F99", "#EFB8C8"])
            // The colors come from the theme 'material': the look of Material You that it always had
            assertEquals(menuBar.systemColors, true)
            let borders = result.config.borders
            assertEquals(borders.width, 2)
            assertEquals(borders.squareCorners, false)
            assertEquals([borders.activeColor, borders.inactiveColor, borders.floatingColor].map { "\($0)" }, ["#B59DF7", "#999D9F", "#EFB8C8"])
            assertEquals(borders.singleWindow, SingleWindowBorder(enabled: true, width: 2, gap: 2))
            // Saving the file by hand reloads it, which is what keeps the menu bar item and the borders in sync with it
            assertEquals(result.config.autoReloadConfig, true)
            // It is the config that the app falls back to
            assertEquals(builtInConfigUrl.lastPathComponent, "builtin-config.lua")
            assertEquals(try String(contentsOf: builtInConfigUrl, encoding: .utf8), try String(contentsOf: projectRoot.appending(path: "builtin-config.lua"), encoding: .utf8))
        }

        /// install.sh replaces a config that is identical to a default config that Inlay has shipped, and only such
        /// a config. The list of their hashes must have the inlay.lua of right now: otherwise the config that
        /// this version installs would be taken for the user's own by the next one, and never updated.
        /// It fails after a change in inlay.lua until scripts/update-default-config-hashes.sh is run
        @Test func testBuiltInConfig_isInTheListOfDefaultConfigs() throws {
            let list = try String(contentsOf: projectRoot.appending(path: "scripts/default-config-hashes.txt"), encoding: .utf8)
            let entries = list.split(separator: "\n").filter { !$0.hasPrefix("#") }.map { $0.components(separatedBy: "  ") }
            // "<sha256>  <the file it was>", the format that install.sh looks for
            for entry in entries {
                assertEquals(entry.count, 2, additionalMsg: "\(entry)")
                assertEquals(entry[0].count, 64, additionalMsg: "\(entry)")
                assertEquals(entry[0].allSatisfy { $0.isHexDigit && !$0.isUppercase }, true, additionalMsg: "\(entry)")
            }
            let hashes = entries.map { $0[0] }
            assertEquals(hashes.count, Set(hashes).count)
            let current = SHA256.hash(data: try Data(contentsOf: projectRoot.appending(path: "inlay.lua"))).map { String(format: "%02x", $0) }.joined()
            assertEquals(hashes.contains(current), true, additionalMsg: "inlay.lua has changed: run scripts/update-default-config-hashes.sh and commit the result")
            assertEquals(entries.last, [current, "inlay.lua"])
            // The inlay.toml of Inlay 0.2, never edited, is replaced by inlay.lua. See: UserConfigSetup
            assertTrue(hashes.contains("25543c4b23fc316894420ec65050900dd4499e2d92d077c0fe76ca74bc3289d6"))
            // The default configs of the versions before inlay.toml: the config of AeroSpace, without any rule.
            // It is the one that the first installations got
            assertEquals(entries.filter { $0[1] == "docs/config-examples/default-config.toml" }.count, 11)
            assertTrue(hashes.contains("40f8d6dea755c66aeacf63e7a8d74a033b1804373b4935cd3c2fe53b014cdd76"))
        }

        /// What the built-in config gives to somebody who installs Inlay without a config of their own
        @Test func testBuiltInConfig_workspacesAndBindings() throws {
            let config = try parse("builtin-config.lua").config
            assertEquals(Array(config.persistentWorkspaces), ["1", "2", "3", "4", "5", "6", "7"])
            assertEquals(config.modes.keys.sorted(), ["main", "resize", "service"])
            func runs(_ binding: String, _ command: String, mode: String = mainModeId) -> Bool {
                let bound = config.modes[mode]?.bindings.values.first { $0.descriptionWithKeyNotation == binding }
                return bound?.commands.strictEquals(parseCommand(command).cmdOrDie) == true
            }
            for (key, workspace) in zip(["1", "2", "3", "4", "5", "6", "7"], 1 ... 7) {
                assertEquals(runs("cmd-alt-\(key)", "workspace \(workspace); mode main"), true, additionalMsg: key)
                // The window keeps its layout: a floating window floats in the other workspace
                assertEquals(runs("cmd-alt-shift-\(key)", "move-node-to-workspace \(workspace)"), true, additionalMsg: key)
            }
            assertEquals(config.workspaceToMonitorForceAssignment["6"]?.count, 2)
            for direction in ["left", "down", "up", "right"] {
                assertEquals(runs("cmd-alt-\(direction)", "focus \(direction)"), true, additionalMsg: direction)
                // move changes the shape of the layout; swap (service mode) keeps it
                assertEquals(runs("cmd-alt-shift-\(direction)", "move \(direction)"), true, additionalMsg: direction)
                assertEquals(runs(direction, "swap \(direction)", mode: "service"), true, additionalMsg: direction)
                assertEquals(runs("shift-\(direction)", "join-with \(direction); mode main", mode: "service"), true, additionalMsg: direction)
            }
            assertTrue(runs("cmd-alt-enter", "fullscreen"))
            assertTrue(runs("cmd-alt-e", "balance-sizes"))
            assertTrue(runs("cmd-alt-g", "arrange-workspace grid"))
            assertTrue(runs("cmd-alt-shift-d", "arrange-workspace dwindle"))
            assertTrue(runs("cmd-alt-shift-w", "arrange-workspace row"))
            assertTrue(runs("cmd-alt-shift-f", "fullscreen off; layout floating tiling"))
            assertTrue(runs("cmd-alt-shift-r", "mode resize"))
            assertTrue(runs("cmd-alt-shift-s", "mode service"))
            // Service mode
            assertTrue(runs("esc", "reload-config; mode main", mode: "service"))
            assertTrue(runs("cmd-alt-shift-s", "mode main", mode: "service"))
            assertTrue(runs("r", "flatten-workspace-tree; mode main", mode: "service"))
            assertTrue(runs("f", "layout floating tiling; mode main", mode: "service"))
            // Resize mode
            assertTrue(runs("esc", "reload-config; mode main", mode: "resize"))
            assertTrue(runs("cmd-alt-shift-r", "mode main", mode: "resize"))
            assertTrue(runs("r", "flatten-workspace-tree; mode main", mode: "resize"))
            assertTrue(runs("up", "resize smart +50", mode: "resize"))
            assertTrue(runs("equal", "resize smart +50", mode: "resize"))
            assertTrue(runs("down", "resize smart -50", mode: "resize"))
            assertTrue(runs("minus", "resize smart -50", mode: "resize"))
            assertTrue(runs("w", "run-callback on_window_detected --for-every-window; mode main", mode: "service"))

            // The shortcuts that Inlay had before 0.7.1 are gone, and so is every one with ctrl
            let main = config.modes[mainModeId]?.bindings.values.map(\.descriptionWithKeyNotation) ?? []
            assertEquals(main.contains("cmd-alt-shift-b"), false)
            assertEquals(main.contains("cmd-alt-shift-enter"), false)
            for (mode, modeConfig) in config.modes {
                for binding in modeConfig.bindings.values.map(\.descriptionWithKeyNotation) {
                    assertEquals(binding.contains("ctrl"), false, additionalMsg: "\(mode): \(binding)")
                }
            }
            assertEquals(config.modes["service"]?.bindings.count, 5 + 4 + 4)
            assertEquals(config.modes["resize"]?.bindings.count, 7)
            // 14 of the workspaces, 8 actions, 8 of the arrows
            assertEquals(config.modes[mainModeId]?.bindings.count, 14 + 8 + 8)
        }

        /// Nothing of the accordion layout, which Inlay doesn't have, and nothing that talks to AeroSpace
        @Test(arguments: ["builtin-config.lua", "inlay.lua"])
        func testBuiltInConfig_noAccordionAndNoAeroSpaceCli(_ file: String) throws {
            let text = try String(contentsOf: projectRoot.appending(path: file), encoding: .utf8)
            let code = text.split(separator: "\n").filter { !$0.trimmingCharacters(in: .whitespaces).hasPrefix("--") }.joined(separator: "\n")
            assertEquals(text.lowercased().contains("accordion"), false)
            assertEquals(code.lowercased().contains("aerospace"), false)
            assertEquals(code.contains("exec-and-forget"), false)
            assertEquals(code.contains("$HOME") || code.contains("/Users/"), false)
        }

        /// The built-in config sends no app anywhere: the workspaces of the user do (here, a config with apps)
        @Test func testBuiltInConfig_windowRules() throws {
            let builtIn = try parse("builtin-config.lua").config
            let moves = builtIn.onWindowDetected.flatMap { $0.run.flatten().filterIsInstance(of: MoveNodeToWorkspaceCommand.self) }
            assertEquals(moves.count, 0)
            let text = try String(contentsOf: projectRoot.appending(path: "builtin-config.lua"), encoding: .utf8)
            for app in ["1password", "raycast", "Amphetamine", "ghostty", "Chrome"] {
                assertEquals(text.contains(app), false, additionalMsg: app)
            }

            let config = try parse("Tests/InlayTests/fixtures/workspaces-with-apps.lua", overBuiltIn: true).config
            func workspace(of appId: String) -> String? {
                config.onWindowDetected.lazy.compactMap { rule -> String? in
                    guard case .legacy(let matcher) = rule.matcher, matcher.appId == appId else { return nil }
                    return rule.run.flatten().filterIsInstance(of: MoveNodeToWorkspaceCommand.self).first?.args.target.val.workspaceNameOrNil()?.raw
                }.first
            }
            assertEquals(workspace(of: "com.mitchellh.ghostty"), "1")
            assertEquals(workspace(of: "dev.zed.Zed"), "2")
            assertEquals(workspace(of: "com.google.Chrome"), "3")
            assertEquals(workspace(of: "com.tinyspeck.slackmacgap"), "4")
            assertEquals(workspace(of: "com.anthropic.claudefordesktop"), "5")
            assertEquals(workspace(of: "com.apple.finder"), nil) // It only floats
            // The last rule is the catch-all one: the tiling windows of every other app float.
            // What it does to each kind of window is in StartupRulesTest
            let last = try #require(config.onWindowDetected.last)
            assertEquals(last.matcher, .command(parseCommand("test %{window-layout} ~= _tiles").cmdOrDie))
            assertTrue(last.run.strictEquals(parseCommand("layout floating").cmdOrDie))
            // The first rule that matches is the only one that runs: the file dialogs first, then the apps
            assertEquals(config.onWindowDetected.filter(\.checkFurtherCallbacks).count, 0)
            guard case .legacy(let first) = config.onWindowDetected[0].matcher, case .legacy(let second) = config.onWindowDetected[1].matcher else { Issue.record("legacy matchers"); return }
            assertEquals(first.windowTitleRegexSubstring != nil, true)
            assertEquals(second.appId, "com.mitchellh.ghostty")
            assertEquals(config.workspaceToMonitorForceAssignment.keys.sorted(), ["1", "2", "3", "4", "5", "6", "7"])
            // 7 is the empty workspace: no rule sends an app to it, and it stays on the main display with 1 to 5
            let targets = config.onWindowDetected.flatMap { $0.run.flatten().filterIsInstance(of: MoveNodeToWorkspaceCommand.self) }
            assertEquals(targets.compactMap { $0.args.target.val.workspaceNameOrNil()?.raw }.contains("7"), false)
            assertEquals(config.workspaceToMonitorForceAssignment["7"], config.workspaceToMonitorForceAssignment["1"])
        }

        @Test func testI3LikeExample() throws {
            let result = try parse("docs/config-examples/i3-like-config-example.lua")
            assertEquals(result.errors, [])
            assertEquals(result.warnings, [])
        }

        @Test func testDesignExample() throws {
            let result = try parse("Tests/InlayTests/fixtures/inlay-example.lua")
            assertEquals(result.errors, [])
            assertEquals(result.warnings, [])
            // The example spells out the defaults of every new table. Only the colors per mode are its own
            assertEquals(result.config.tiling, TilingConfig())
            assertEquals(result.config.menuBar, MenuBarConfig())
            assertEquals(result.config.borders.copy(\.modeColors, [:]), BordersConfig())
            assertEquals(result.config.borders.modeColors.keys.sorted(), ["resize", "service"])
            // The persistent workspaces are the ones of the built-in config
            assertEquals(result.config.persistentWorkspaces, try parse("builtin-config.lua").config.persistentWorkspaces)
        }
    }
}
