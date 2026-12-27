# Lumen Cinema

Serve the dist folder over HTTP. There is no build step.

```sh
python3 -m http.server 5173 --directory dist --bind 127.0.0.1
```

Open [the local demo](http://127.0.0.1:5173). The theatre starts at E9 when available. Choose a seat, drag to look around and use Book Seat to review it or add more seats. Click LUMEN for tickets, calibration and lighting. Use the adjacent-seat controls to compare available seats. Demo bookings live in the current browser's local storage under `lumen-tickets`. There is no payment service or live inventory.

## Model

This fictional room is defined in [seats.js](dist/seats.js). It has a flat 14 × 5.86 m screen with the lower edge 1.45 m above the front floor. The numbered chart shows all 144 seats in three blocks. Inside the room the eight rows curve slightly, with an extra 1.35 m aisle behind row C and a 0.12 m rise at the landing. The model uses a 0.72 m seat pitch, 1.22 m row spacing and a rise of 0.24 m per row. Eye height is 1.16 m above the tier. The overview is a stylized map.

[theatre.js](dist/theatre.js) projects the room, seats and film plane from the selected seat. Distance is measured to the screen centre. The angle shown is the horizontal span between screen edges in plan view. Calibrate sets the focal length in pixels to the viewport width multiplied by the ratio of eye distance to measured display width. Measure the visible preview width in centimetres. Sit centred and recalibrate after changing window size or orientation.

The projection uses [original generated artwork](artwork.md).

## License

Lumen’s source code is available under the [MIT License](LICENSE).

Bundled fonts and icons retain their original licenses.

- [Archivo](dist/assets/archivo-license.txt), [DM Sans](dist/assets/dm-license.txt) and [Manrope](dist/assets/manrope-license.txt) use the SIL Open Font License 1.1.
- [Lucide icons](dist/assets/lucide-license.txt) include the Lucide and Feather license notices.
