import SwiftUI

private enum NovaPalette {
    static let background = Color(red: 16/255, green: 23/255, blue: 21/255)
    static let panel = Color(red: 26/255, green: 36/255, blue: 32/255)
    static let panelRaised = Color(red: 31/255, green: 43/255, blue: 37/255)
    static let line = Color.white.opacity(0.08)
    static let text = Color(red: 238/255, green: 244/255, blue: 239/255)
    static let muted = Color(red: 145/255, green: 161/255, blue: 151/255)
    static let green = Color(red: 82/255, green: 214/255, blue: 154/255)
    static let gold = Color(red: 232/255, green: 189/255, blue: 105/255)
}

private enum NovaTab: String, CaseIterable, Identifiable {
    case overview = "Overview"
    case play = "Play"
    case bots = "Bots"
    case learn = "Learn"
    case profile = "Profile"

    var id: String { rawValue }
    var symbol: String {
        switch self {
        case .overview: return "square.grid.2x2.fill"
        case .play: return "chessboard"
        case .bots: return "sparkles"
        case .learn: return "book.closed.fill"
        case .profile: return "person.crop.circle"
        }
    }
}

struct ContentView: View {
    @State private var selectedTab: NovaTab = .overview
    @State private var showingComingSoon = false

    var body: some View {
        ZStack {
            NovaPalette.background.ignoresSafeArea()
            VStack(spacing: 0) {
                topBar
                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 20) {
                        welcomeHeader
                        heroCard
                        statsGrid
                        lowerDashboard
                    }
                    .padding(.horizontal, 20)
                    .padding(.top, 24)
                    .padding(.bottom, 28)
                    .frame(maxWidth: 760)
                    .frame(maxWidth: .infinity)
                }
                bottomNavigation
            }
        }
        .preferredColorScheme(.dark)
        .alert("Coming soon", isPresented: $showingComingSoon) {
            Button("OK", role: .cancel) { }
        } message: {
            Text("This native section is being built. No game functions are connected yet.")
        }
    }

    private var topBar: some View {
        HStack(spacing: 11) {
            ZStack {
                RoundedRectangle(cornerRadius: 11)
                    .fill(LinearGradient(colors: [NovaPalette.green, Color(red: 33/255, green: 150/255, blue: 108/255)], startPoint: .topLeading, endPoint: .bottomTrailing))
                    .frame(width: 36, height: 36)
                Image(systemName: "pawprint.fill")
                    .font(.system(size: 17, weight: .bold))
                    .foregroundStyle(NovaPalette.background)
            }
            HStack(spacing: 0) {
                Text("Chess").foregroundStyle(NovaPalette.text)
                Text("Nova").foregroundStyle(NovaPalette.green)
            }
            .font(.system(size: 20, weight: .heavy, design: .rounded))
            Spacer()
            HStack(spacing: 6) {
                Circle().fill(NovaPalette.green).frame(width: 7, height: 7)
                Text("ALL SYSTEMS READY")
                    .font(.system(size: 9, weight: .bold, design: .rounded))
                    .tracking(0.8)
                    .foregroundStyle(NovaPalette.muted)
            }
            Button { showingComingSoon = true } label: {
                Image(systemName: "bell")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(NovaPalette.muted)
                    .frame(width: 36, height: 36)
                    .background(NovaPalette.panelRaised, in: RoundedRectangle(cornerRadius: 11))
                    .overlay(RoundedRectangle(cornerRadius: 11).stroke(NovaPalette.line))
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 13)
        .background(NovaPalette.background.opacity(0.98))
        .overlay(alignment: .bottom) { Rectangle().fill(NovaPalette.line).frame(height: 1) }
    }

    private var welcomeHeader: some View {
        VStack(alignment: .leading, spacing: 7) {
            Text("CHESSNOVA OVERVIEW")
                .font(.system(size: 10, weight: .heavy, design: .rounded))
                .tracking(1.8)
                .foregroundStyle(NovaPalette.green)
            HStack(alignment: .firstTextBaseline) {
                Text("Welcome, Guest player.")
                    .font(.system(size: 25, weight: .bold, design: .rounded))
                    .tracking(-0.8)
                    .foregroundStyle(NovaPalette.text)
                    .minimumScaleFactor(0.8)
                    .lineLimit(1)
                Spacer(minLength: 0)
            }
            Text("Your chess activity, progress, and next challenge — all in one place.")
                .font(.system(size: 13))
                .foregroundStyle(NovaPalette.muted)
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private var heroCard: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 10) {
                Text("YOUR NEXT MOVE")
                    .font(.system(size: 10, weight: .heavy, design: .rounded))
                    .tracking(1.5)
                    .foregroundStyle(NovaPalette.green)
                Text("Your first game starts here.")
                    .font(.system(size: 20, weight: .bold, design: .rounded))
                    .foregroundStyle(NovaPalette.text)
                    .fixedSize(horizontal: false, vertical: true)
                Text("Pick a bot at your level. Your rating, results, and match history will populate as you play.")
                    .font(.system(size: 12))
                    .foregroundStyle(NovaPalette.muted)
                    .lineSpacing(3)
                    .fixedSize(horizontal: false, vertical: true)
                Button { showingComingSoon = true } label: {
                    HStack(spacing: 8) {
                        Text("Choose an opponent")
                        Image(systemName: "arrow.right")
                    }
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(NovaPalette.background)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(NovaPalette.green, in: RoundedRectangle(cornerRadius: 10))
                }
                .buttonStyle(.plain)
                .padding(.top, 3)
            }
            Spacer(minLength: 0)
            ZStack {
                Circle().fill(NovaPalette.green.opacity(0.09)).frame(width: 104, height: 104)
                Image(systemName: "crown.fill")
                    .font(.system(size: 40, weight: .medium))
                    .foregroundStyle(NovaPalette.gold)
                    .overlay(alignment: .bottom) {
                        Image(systemName: "pawprint.fill")
                            .font(.system(size: 22, weight: .bold))
                            .foregroundStyle(NovaPalette.green)
                            .offset(y: 23)
                    }
            }
            .frame(width: 100)
        }
        .padding(20)
        .background(
            ZStack {
                LinearGradient(colors: [Color(red: 30/255, green: 48/255, blue: 38/255), NovaPalette.panel], startPoint: .topLeading, endPoint: .bottomTrailing)
                RadialGradient(colors: [NovaPalette.green.opacity(0.13), .clear], center: .trailing, startRadius: 5, endRadius: 180)
            },
            in: RoundedRectangle(cornerRadius: 18)
        )
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(NovaPalette.green.opacity(0.15)))
    }

    private var statsGrid: some View {
        LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
            StatCard(icon: "chess", title: "Current rating", value: "1,200", detail: "Peak 1,200")
            StatCard(icon: "clock", title: "Games played", value: "0", detail: "0 wins · 0 losses · 0 draws")
            StatCard(icon: "sparkles", title: "Puzzles solved", value: "0", detail: "0 day current streak")
            StatCard(icon: "crown", title: "Win rate", value: "—", detail: "Appears after your first game")
        }
    }

    private var lowerDashboard: some View {
        VStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Text("Rating journey").font(.system(size: 14, weight: .bold, design: .rounded))
                    Spacer()
                    Text("VIEW STATS ↗")
                        .font(.system(size: 9, weight: .heavy))
                        .tracking(0.6)
                        .foregroundStyle(NovaPalette.green)
                }
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text("1,200").font(.system(size: 29, weight: .heavy, design: .rounded))
                    Text("Current rating").font(.system(size: 10)).foregroundStyle(NovaPalette.muted)
                }
                RatingPlaceholderChart()
                    .frame(height: 82)
            }
            .dashboardPanel()

            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Text("Jump back in").font(.system(size: 14, weight: .bold, design: .rounded))
                    Spacer()
                    Text("QUICK PLAY").font(.system(size: 9, weight: .bold)).tracking(0.8).foregroundStyle(NovaPalette.muted)
                }
                HStack(spacing: 9) {
                    QuickAction(title: "Blitz", subtitle: "5 min", symbol: "bolt.fill") { showingComingSoon = true }
                    QuickAction(title: "Rapid", subtitle: "10 min", symbol: "clock") { showingComingSoon = true }
                    QuickAction(title: "Puzzles", subtitle: "Train tactics", symbol: "sparkles") { showingComingSoon = true }
                }
                Divider().overlay(NovaPalette.line)
                HStack(spacing: 12) {
                    Text("🐈‍⬛").font(.system(size: 30))
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Athena · 2,400").font(.system(size: 12, weight: .bold))
                        Text("Featured opponent · Advanced").font(.system(size: 10)).foregroundStyle(NovaPalette.muted)
                    }
                    Spacer()
                    Text("PROFILE").font(.system(size: 9, weight: .heavy)).foregroundStyle(NovaPalette.green)
                }
            }
            .dashboardPanel()

            VStack(alignment: .leading, spacing: 13) {
                HStack {
                    Text("Recent games").font(.system(size: 14, weight: .bold, design: .rounded))
                    Spacer()
                    Text("STATISTICS").font(.system(size: 9, weight: .heavy)).foregroundStyle(NovaPalette.green)
                }
                VStack(spacing: 8) {
                    Image(systemName: "chess.queen")
                        .font(.system(size: 27))
                        .foregroundStyle(NovaPalette.muted)
                    Text("No completed games yet").font(.system(size: 12, weight: .bold))
                    Text("Your match history will show up here after your first game.")
                        .font(.system(size: 10))
                        .foregroundStyle(NovaPalette.muted)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 16)
            }
            .dashboardPanel()

            VStack(alignment: .leading, spacing: 13) {
                HStack {
                    Text("Daily training").font(.system(size: 14, weight: .bold, design: .rounded))
                    Spacer()
                    Text("0 DAY STREAK")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(NovaPalette.green)
                        .padding(.horizontal, 9)
                        .padding(.vertical, 5)
                        .background(NovaPalette.green.opacity(0.1), in: Capsule())
                }
                HStack(spacing: 12) {
                    Text("🧩").font(.system(size: 34))
                    VStack(alignment: .leading, spacing: 4) {
                        Text("0 puzzle days completed").font(.system(size: 12, weight: .bold))
                        Text("Today's challenge is waiting for you.")
                            .font(.system(size: 10))
                            .foregroundStyle(NovaPalette.muted)
                    }
                }
                Button { showingComingSoon = true } label: {
                    HStack { Text("Solve today's puzzle"); Image(systemName: "arrow.right") }
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(NovaPalette.background)
                        .padding(.horizontal, 13)
                        .padding(.vertical, 9)
                        .background(NovaPalette.green, in: RoundedRectangle(cornerRadius: 9))
                }
                .buttonStyle(.plain)
                Divider().overlay(NovaPalette.line)
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Account sync").font(.system(size: 11, weight: .semibold))
                        Text("Guest mode · progress stays on this device")
                            .font(.system(size: 10)).foregroundStyle(NovaPalette.muted)
                    }
                    Spacer()
                    Text("SIGN IN").font(.system(size: 9, weight: .heavy)).foregroundStyle(NovaPalette.green)
                }
            }
            .dashboardPanel()
        }
    }

    private var bottomNavigation: some View {
        HStack(spacing: 0) {
            ForEach(NovaTab.allCases) { tab in
                Button {
                    if tab == .overview {
                        selectedTab = .overview
                    } else {
                        selectedTab = tab
                        showingComingSoon = true
                    }
                } label: {
                    VStack(spacing: 5) {
                        Image(systemName: tab.symbol).font(.system(size: 17, weight: .semibold))
                        Text(tab.rawValue).font(.system(size: 9, weight: .semibold))
                    }
                    .foregroundStyle(selectedTab == tab ? NovaPalette.green : NovaPalette.muted)
                    .frame(maxWidth: .infinity)
                    .padding(.top, 11)
                    .padding(.bottom, 8)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
        .background(NovaPalette.panel)
        .overlay(alignment: .top) { Rectangle().fill(NovaPalette.line).frame(height: 1) }
    }
}

private struct StatCard: View {
    let icon: String
    let title: String
    let value: String
    let detail: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(title).font(.system(size: 10, weight: .medium)).foregroundStyle(NovaPalette.muted)
                Spacer(minLength: 0)
                Image(systemName: icon == "chess" ? "chess.pawn.fill" : icon == "crown" ? "crown.fill" : icon == "clock" ? "clock" : "sparkles")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(NovaPalette.green)
            }
            Text(value).font(.system(size: 25, weight: .heavy, design: .rounded)).tracking(-0.8).foregroundStyle(NovaPalette.text)
            Text(detail).font(.system(size: 9, weight: .medium)).foregroundStyle(NovaPalette.green).lineLimit(1).minimumScaleFactor(0.75)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(NovaPalette.panel, in: RoundedRectangle(cornerRadius: 15))
        .overlay(RoundedRectangle(cornerRadius: 15).stroke(NovaPalette.line))
    }
}

private struct QuickAction: View {
    let title: String
    let subtitle: String
    let symbol: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                Image(systemName: symbol).font(.system(size: 17, weight: .bold)).foregroundStyle(NovaPalette.green)
                Text(title).font(.system(size: 11, weight: .bold)).foregroundStyle(NovaPalette.text)
                Text(subtitle).font(.system(size: 9)).foregroundStyle(NovaPalette.muted).lineLimit(1).minimumScaleFactor(0.7)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(11)
            .background(NovaPalette.panelRaised, in: RoundedRectangle(cornerRadius: 11))
        }
        .buttonStyle(.plain)
    }
}

private struct RatingPlaceholderChart: View {
    var body: some View {
        GeometryReader { proxy in
            ZStack {
                VStack {
                    ForEach(0..<3) { _ in
                        Rectangle().fill(NovaPalette.line).frame(height: 1)
                        Spacer()
                    }
                }
                Path { path in
                    let points: [CGPoint] = [
                        CGPoint(x: 0, y: proxy.size.height * 0.72),
                        CGPoint(x: proxy.size.width * 0.18, y: proxy.size.height * 0.61),
                        CGPoint(x: proxy.size.width * 0.36, y: proxy.size.height * 0.68),
                        CGPoint(x: proxy.size.width * 0.55, y: proxy.size.height * 0.38),
                        CGPoint(x: proxy.size.width * 0.76, y: proxy.size.height * 0.48),
                        CGPoint(x: proxy.size.width, y: proxy.size.height * 0.20)
                    ]
                    path.addLines(points)
                }
                .stroke(NovaPalette.green.opacity(0.75), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                LinearGradient(colors: [NovaPalette.green.opacity(0.12), .clear], startPoint: .top, endPoint: .bottom)
                    .mask(
                        Path { path in
                            path.move(to: CGPoint(x: 0, y: proxy.size.height * 0.72))
                            path.addLine(to: CGPoint(x: proxy.size.width * 0.18, y: proxy.size.height * 0.61))
                            path.addLine(to: CGPoint(x: proxy.size.width * 0.36, y: proxy.size.height * 0.68))
                            path.addLine(to: CGPoint(x: proxy.size.width * 0.55, y: proxy.size.height * 0.38))
                            path.addLine(to: CGPoint(x: proxy.size.width * 0.76, y: proxy.size.height * 0.48))
                            path.addLine(to: CGPoint(x: proxy.size.width, y: proxy.size.height * 0.20))
                            path.addLine(to: CGPoint(x: proxy.size.width, y: proxy.size.height))
                            path.addLine(to: CGPoint(x: 0, y: proxy.size.height))
                            path.closeSubpath()
                        }
                    )
            }
        }
    }
}

private extension View {
    func dashboardPanel() -> some View {
        self
            .padding(17)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(NovaPalette.panel, in: RoundedRectangle(cornerRadius: 15))
            .overlay(RoundedRectangle(cornerRadius: 15).stroke(NovaPalette.line))
    }
}
