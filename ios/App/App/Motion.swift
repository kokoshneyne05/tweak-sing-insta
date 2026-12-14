import UIKit
import Capacitor
import CoreMotion

final class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(HopMotionPlugin())
    }
}

// Use Apple's fused gyroscope and accelerometer data. Reading the gravity
// vector avoids accumulating drift when holding a turn. No heading is needed.
@objc(HopMotionPlugin)
final class HopMotionPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "HopMotionPlugin"
    let jsName = "HopMotion"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]

    private let motion = CMMotionManager()
    private var requested = false

    override func load() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(suspendTracking),
                           name: UIApplication.willResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(resumeTracking),
                           name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.motion.isDeviceMotionAvailable else {
                call.reject("Motion sensor unavailable")
                return
            }
            self.requested = true
            self.resumeTracking()
            call.resolve()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.requested = false
            self.suspendTracking()
            call.resolve()
        }
    }

    @objc private func resumeTracking() {
        guard requested, !motion.isDeviceMotionActive,
              UIApplication.shared.applicationState == .active else { return }
        motion.deviceMotionUpdateInterval = 1.0 / 50.0
        motion.startDeviceMotionUpdates(using: .xArbitraryZVertical, to: .main) { [weak self] data, error in
            guard let self = self, self.requested else { return }
            if error != nil {
                self.suspendTracking()
                self.notifyListeners("sample", data: ["failed": true])
                return
            }
            if let gravity = data?.gravity {
                self.notifyListeners("sample", data: ["x": gravity.x, "y": gravity.y])
            }
        }
    }

    @objc private func suspendTracking() {
        motion.stopDeviceMotionUpdates()
    }

    deinit {
        motion.stopDeviceMotionUpdates()
        NotificationCenter.default.removeObserver(self)
    }
}
