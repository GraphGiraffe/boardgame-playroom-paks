# Звуки Морского боя

Оригинальные сигналы PlayRoom от GraphGiraffe, CC BY-NC-SA 4.0. Мастера
WAV PCM16, 22050 Гц, моно хранятся в [source/audio](source/audio).
Генератор из корня коллекции — `python3 scripts/generate_battleship_sounds.py --output-dir /tmp/fleet-grid-masters`.
`sdk.py import-asset` переносит WAV без перекодирования и записывает SHA-256
в `sdk/assets.json`. Для этих сигналов длительность буфера влияет на передачу
хода. В локальном WebKit MP3 потопления декодируется в 653 мс вместо 580 мс
у исходного WAV.
`start` — короткая сирена, `miss` — всплеск, `hit` — удар, `sunk` — погружение.
`sea.sunk` заменяет `sea.hit`; при скрытом потоплении всегда звучит обычное попадание.
`sounds.js` ссылается на WAV через `PlayroomPack.asset`. Устанавливаемый JSON
содержит по одному сэмплу каждого сигнала для автономного воспроизведения.
