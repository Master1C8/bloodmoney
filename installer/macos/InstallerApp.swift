// Layout adapted from the VN Revival Murder of Sonic installer.
import AppKit
import SwiftUI

@main
struct BloodmoneyInstaller: App {
    @StateObject private var state = InstallerState()

    var body: some Scene {
        WindowGroup("BLOODMONEY! — VN Revival") {
            InstallerView(state: state)
                .frame(width: 520, height: 420)
        }
        .windowResizability(.contentSize)
    }
}

struct InstallerView: View {
    @ObservedObject var state: InstallerState

    var body: some View {
        VStack(spacing: 22) {
            Spacer(minLength: 4)
            Image(systemName: state.phase.icon)
                .font(.system(size: 60, weight: .semibold))
                .foregroundStyle(state.phase.color)
                .symbolEffect(.pulse, isActive: state.phase == .installing)
            VStack(spacing: 8) {
                Text(state.phase.title)
                    .font(.system(size: 27, weight: .bold, design: .rounded))
                Text(state.message)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                    .textSelection(.enabled)
                    .frame(maxWidth: 420)
            }
            if state.phase == .installing {
                ProgressView().progressViewStyle(.linear).frame(width: 320)
            } else if state.phase != .ready {
                Picker("Game language", selection: $state.language) {
                    ForEach(state.languages) { language in
                        Text(language.nativeLanguageName).tag(language.runtimeCode)
                    }
                }
                .pickerStyle(.menu)
                .frame(width: 360)
                Text(state.game?.path ?? "Choose the extracted Windows game folder.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
                    .truncationMode(.middle)
                    .help(state.game?.path ?? "")
            }
            Spacer()
            if state.phase == .ready {
                HStack {
                    Button("Change language") { state.chooseLanguage() }
                    Button("Launch game") { state.launch() }
                        .buttonStyle(.borderedProminent)
                        .controlSize(.large)
                        .keyboardShortcut(.defaultAction)
                        .disabled(!state.canLaunch)
                }
            } else if state.phase != .installing {
                HStack {
                    Button("Game folder…") { state.chooseFolder() }
                    Button(state.language == "en" ? "Restore English" : "Install localization") {
                        Task { await state.install() }
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
                    .keyboardShortcut(.defaultAction)
                    .disabled(state.game == nil || state.languages.isEmpty || state.playing)
                }
            }
        }
        .multilineTextAlignment(.center)
        .tint(Color(red: 0.73, green: 0.19, blue: 0.33))
        .padding(30)
    }
}

enum Phase {
    case choosing, installing, ready, failed

    var title: String {
        switch self {
        case .choosing: "Choose a language"
        case .installing: "Installing localization"
        case .ready: "Your game is ready"
        case .failed: "Check the installation"
        }
    }

    var icon: String {
        switch self {
        case .choosing: "globe.europe.africa.fill"
        case .installing: "arrow.down.circle.fill"
        case .ready: "checkmark.circle.fill"
        case .failed: "exclamationmark.triangle.fill"
        }
    }

    var color: Color {
        switch self {
        case .choosing, .installing: Color(red: 0.73, green: 0.19, blue: 0.33)
        case .ready: .green
        case .failed: .orange
        }
    }
}

struct Language: Decodable, Identifiable {
    var runtimeCode: String
    var nativeLanguageName: String
    var id: String { runtimeCode }
}

private struct InstallerFailure: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

@MainActor
final class InstallerState: ObservableObject {
    @Published var phase = Phase.choosing
    @Published var message = "Close BLOODMONEY! before installing or switching languages."
    @Published var language = "ru"
    @Published private(set) var game: URL?
    @Published private(set) var playing = false

    let languages: [Language]
    private let bottles = FileManager.default.homeDirectoryForCurrentUser
        .appending(path: "Library/Application Support/CrossOver/Bottles")
    private let wine = URL(filePath: "/Applications/CrossOver.app/Contents/SharedSupport/CrossOver/bin/wine")
    private let engine = Bundle.main.url(forAuxiliaryExecutable: "localization-engine")

    init() {
        if let file = Bundle.main.url(forResource: "Languages", withExtension: "json"),
           let data = try? Data(contentsOf: file),
           let catalog = try? JSONDecoder().decode([Language].self, from: data) {
            languages = catalog
        } else {
            languages = []
            phase = .failed
            message = "The language catalog is missing. Extract the installer again."
        }
        let stored = UserDefaults.standard.string(forKey: "GamePath").map { URL(filePath: $0) }
        let standard = bottles.appending(path: "BLOODMONEY/drive_c/Program Files/BLOODMONEY/Click Me")
        for folder in [stored, standard].compactMap({ $0 }) {
            if let result = try? Self.call(engine, ["inspect", folder.path]) {
                select(result)
                break
            }
        }
    }

    private func select(_ result: String) {
        let values = result.split(separator: "\n", maxSplits: 1)
        guard values.count == 2 else { return }
        game = URL(filePath: String(values[1]))
        language = values[0] == "en" ? "ru" : String(values[0])
    }

    func chooseFolder() {
        let panel = NSOpenPanel()
        panel.canChooseFiles = false
        panel.canChooseDirectories = true
        panel.prompt = "Choose Game Folder"
        panel.message = "Select the folder containing BLOODMONEY!.exe."
        guard panel.runModal() == .OK, let folder = panel.url else { return }
        do {
            select(try Self.call(engine, ["inspect", folder.path]))
            chooseLanguage()
        } catch {
            phase = .failed
            message = error.localizedDescription
        }
    }

    func chooseLanguage() {
        phase = .choosing
        message = playing ? "Close the game before changing the language."
                          : "Close BLOODMONEY! before installing or switching languages."
    }

    func install() async {
        guard let game, !playing, phase != .installing else { return }
        if isRunning(game) {
            phase = .failed
            message = "Close BLOODMONEY! before installing or switching languages."
            return
        }
        let chosen = language
        let helper = engine
        phase = .installing
        message = "Verifying the game files and applying the selected language."
        do {
            _ = try await Task.detached(priority: .userInitiated) {
                try Self.call(helper, ["install", game.path, chosen])
            }.value
            UserDefaults.standard.set(game.path, forKey: "GamePath")
            phase = .ready
            message = chosen == "en" ? "The original English text has been restored."
                                     : "The selected language is installed."
            if !canLaunch {
                message += " Open BLOODMONEY! from its CrossOver bottle."
            }
        } catch {
            phase = .failed
            message = error.localizedDescription
        }
    }

    private var bottle: String? {
        guard let game else { return nil }
        let prefix = bottles.standardizedFileURL.path + "/"
        let path = game.standardizedFileURL.path
        if path.hasPrefix(prefix) {
            return path.dropFirst(prefix.count).split(separator: "/").first.map(String.init)
        }
        let standard = bottles.appending(path: "BLOODMONEY")
        if FileManager.default.fileExists(atPath: standard.path) { return "BLOODMONEY" }
        return nil
    }

    var canLaunch: Bool {
        !playing && bottle != nil && FileManager.default.isExecutableFile(atPath: wine.path)
    }

    private func windowsPath(_ folder: URL) -> String {
        let path = folder.standardizedFileURL.path
        if let bottle {
            let drive = bottles.appending(path: bottle + "/drive_c").standardizedFileURL.path
            if path.hasPrefix(drive + "/") {
                return "C:" + path.dropFirst(drive.count).replacingOccurrences(of: "/", with: "\\")
            }
        }
        return "Z:" + path.replacingOccurrences(of: "/", with: "\\")
    }

    private func isRunning(_ folder: URL) -> Bool {
        let process = Process()
        let pipe = Pipe()
        process.executableURL = URL(filePath: "/bin/ps")
        process.arguments = ["-axo", "comm="]
        process.standardOutput = pipe
        process.standardError = FileHandle.nullDevice
        guard (try? process.run()) != nil else { return false }
        let output = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
        process.waitUntilExit()
        let gamePath = windowsPath(folder) + "\\BLOODMONEY!.exe"
        let hostPath = "Z:" + folder.path.replacingOccurrences(of: "/", with: "\\") + "\\BLOODMONEY!.exe"
        return output.split(separator: "\n").contains {
            $0.caseInsensitiveCompare(gamePath) == .orderedSame ||
                $0.caseInsensitiveCompare(hostPath) == .orderedSame
        }
    }

    func launch() {
        guard let game, let bottle, canLaunch else { return }
        guard !isRunning(game) else {
            message = "BLOODMONEY! is already running."
            return
        }
        let process = Process()
        let windowsPath = windowsPath(game)
        process.executableURL = wine
        process.arguments = ["--bottle", bottle, "--workdir", windowsPath, "--cx-app",
                             windowsPath + "\\BLOODMONEY!.exe", "--disable-direct-composition",
                             "--use-angle=d3d11", "--in-process-gpu"]
        var environment = ProcessInfo.processInfo.environment
        environment["CX_GRAPHICS_BACKEND"] = "dxvk"
        process.environment = environment
        process.standardOutput = FileHandle.nullDevice
        process.standardError = FileHandle.nullDevice
        process.terminationHandler = { [weak self] child in
            let status = child.terminationStatus
            Task { @MainActor in
                self?.playing = false
                if status != 0 { self?.message = "CrossOver could not launch the game. Open it from its bottle." }
            }
        }
        do {
            try process.run()
            playing = true
        } catch {
            message = error.localizedDescription
        }
    }

    nonisolated private static func call(_ helper: URL?, _ args: [String]) throws -> String {
        guard let helper else { throw InstallerFailure(message: "The installation engine is missing.") }
        let process = Process()
        let pipe = Pipe()
        process.executableURL = helper
        process.arguments = args
        process.standardOutput = pipe
        process.standardError = pipe
        try process.run()
        let output = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
            .trimmingCharacters(in: .newlines)
        process.waitUntilExit()
        if process.terminationStatus == 0, output.hasPrefix("SUCCESS\n") {
            return String(output.dropFirst(8))
        }
        let message = output.hasPrefix("ERROR\n") ? String(output.dropFirst(6)) : output
        throw InstallerFailure(message: message.isEmpty ? "The installation engine could not finish." : message)
    }
}
