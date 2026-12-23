// L68 · Đuốc: đuốc cán gỗ quấn vải tẩm dầu, lửa cháy; bám cán.
import { duoc, vat } from './_vat.js';
export const asset = vat('L68', 'Đuốc', K => duoc(K.o([0, .18, 0]), .7), { mood: 'dem', moodO: { hI: .5, kI: 1.4 }, den: [[0, .85, .1, 1.1, 3.5]], nghieng: [0, 0, -.12] });
