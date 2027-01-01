# Riding with sensors

## Wattbike Atom, Garmin heart rate and Zwift controls

1. Close other apps connected to the bike. Turn the cranks and open **Options → Devices**. Choose **Connect a device** and select the Atom. Check that watts and rpm respond to pedaling. The game uses simulated road speed for movement. A trainer wheel speed, when available, appears separately.
2. Wear the Garmin strap. If it broadcasts Bluetooth heart rate, add it with the same button. For ANT+, choose **Connect ANT+ stick**, grant access to your USB adapter, then choose the heart rate device number. If using a watch, enable its heart rate broadcast mode first. The game reads a live sensor broadcast and does not use Garmin Connect.
3. Press a button on each Zwift controller and add it over Bluetooth. Pair each independently advertised half. Watch the last button label, then open **Options → Controls** to assign your preferred ride actions. On a Click, plus and minus change gears or workout targets. In menus they move between buttons, and pressing both quickly confirms.
4. In **Rider and trainer**, choose virtual gears to shift from the controllers. If you prefer to shift on the Atom itself, select your bike’s own gears. Set hill feel independently. Use the 1% slope test while stationary in the menu to check control. If the bike offers only Cycling Power, it can provide watts and possibly cadence, but the game cannot change resistance through that service.
5. Save a local setup slot after pairing. A slot captures the paired device list, rider name, weight, FTP, heart rate maximum, gearing, assistance, connection preferences and button assignments. Loading a slot reloads the game. Progress, cosmetics and ride history are shared. Re-save after changing a setup.

## Connections

The game stays in one HTML file. Support depends on browser APIs, operating system permissions, drivers, trainer firmware and sensor broadcasts. The pairing screen checks for the browser APIs independently. Try a recent Chromium browser on a computer first. If local file permissions are limited, serve the built file from localhost or HTTPS. See [Web Bluetooth availability](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API) and [WebUSB availability](https://developer.mozilla.org/en-US/docs/Web/API/WebUSB_API).

| Platform | What to try |
| --- | --- |
| Windows | Chrome or Edge. USB requires a compatible driver and exclusive access to the stick. |
| Linux and Steam Deck desktop mode | Chromium with USB access and suitable device permissions. Web Bluetooth depends on the browser build and system Bluetooth support. |
| macOS | Chrome or Edge with Bluetooth and USB permissions. |
| Android | Chrome with Bluetooth permissions. USB also needs host mode and a compatible adapter. |
| iPhone and iPad | Standard Safari lacks the required device APIs. Use keyboard or simulation where available. Direct sensor pairing needs a separate compatible client or bridge. |

The ANT+ path targets Garmin/Dynastream USB2 and USB-m IDs 0fcf:1008 and 0fcf:1009 with background scanning, extended messages and enough channels for your selections. Channel zero discovers devices. The numbered channels are FE-C, HR, power and cadence respectively. Check the number before selecting a trainer in a shared room. Connections use the saved number and transmission type when the stick is reopened. Plugging the stick back in requires reopening it. Signal strength appears when the stick supplies RSSI. USB delivery acknowledgements alone do not establish that a trainer applied the requested load.

Select one source per role. Disconnect a source before changing transports. A power meter can supply power while the trainer controls resistance. Automatic cadence uses a separate cadence sensor first, then cadence from the power source or trainer. Missing cadence may be estimated in the ride. Stale power readings stop driving the rider. Use **Automatic connections** to limit which saved devices reconnect. Bluetooth permissions can expire across restarts.

Spin-down requests depend on trainer support. Follow your trainer’s own instructions and use its manufacturer app when necessary. Pedal zero offset is separate. Zwift haptics are opt-in and experimental on compatible modern controllers. Standard Bluetooth battery readings appear when available, with a low alert at 15%. A controller exposing only two buttons can use only two individual ride bindings at once.

## Ride modes and testing

Simulation keeps the original physics. Hybrid reduces uphill grade by the selected percentage. Arcade halves climbs and allows a five-second sprint while pedaling, with a 30-second cooldown. Assisted rides skip segment records. Races and structured training keep normal physics. Assign a pause button or press R outside races. The paddles brake on roads and retain their trick controls in jump zones. Left and right choose roads at junctions and change lateral position elsewhere.

**Simulate a ride** uses the keyboard rider. If you have no bike yet, the game opens the Bike Shop first. Automated tests also exercise the device protocols with synthetic packets. Run `npm test`, then `npm run build` and the browser checks `node test/controller-ride.mjs`, `node test/devices.mjs` and `node test/ble.mjs link`. These tests cannot establish physical compatibility. For a hardware check, compare watts, cadence and HR against the bike and Garmin, try shifting, verify a flat return after ending ERG and check reconnection after waking each sensor.

## Recommended follow-up work

1. Record a hardware compatibility matrix starting with the Atom generation, firmware, USB stick ID and exact Zwift controller model. Check FE-C and FTMS separately, including disconnects while in ERG. Keep anonymized packet fixtures for regression tests.
2. Add a native companion or bridge for iOS and other browsers without the device APIs. Keep pairing permissions local and provide a visible way to release resistance control.
3. Split the menus and ride input handling out of main.js. Test source changes during a workout, race and trainer disconnect using one reusable simulated radio harness.
4. Add a ride summary indicator for assisted rides and distinguish estimated cadence from measured cadence in activity exports.

## Protocol references

The ANT+ implementation uses a background scanning channel as described in [ANT channel search and background scanning](https://devzone.nordicsemi.com/cfs-file/__key/communityserver-discussions-components-files/4/ANT_5F00_AN11_5F00_ANT_5F00_Channel_5F00_Search_5F00_and_5F00_Background_5F00_Scanning_5F00_Channel.pdf). Additional implementation references include [ant-plus-next](https://github.com/Benjamin-Stefan/ant-plus-next), [Bluetooth SIG FTMS test procedures](https://files.bluetooth.com/wp-content/uploads/dlm_uploads/2024/10/FTMS.TS_.p6.pdf) and the [community Zwift Ride protocol notes](https://github.com/ajchellew/zwiftplay/issues/5).
