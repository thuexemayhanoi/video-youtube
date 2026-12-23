// L51 · Vò rượu: vò rượu bịt vải đỏ đất, dán chữ, chén kèm; bám cổ vò.
import { chen, voRuou, vat } from './_vat.js';
export const asset = vat('L51', 'Vò rượu', K => { voRuou(K, 1, .24); chen(K.o([.27, 0, .08]), .8, 1.1); chen(K.o([.23, 0, -.08]), .8, 1.1); }, { ds: .7, bam: [0, .34, .06] });
