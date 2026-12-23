// L25 · Nghiên mực: nghiên đá chạm mây, mực loang và thỏi mực; bám cạnh nghiên.
import { nghien, vat } from './_vat.js';
export const asset = vat('L25', 'Nghiên mực', K => { K.o([0, 0, 0], 0).hop('go', .5, [0, .005, 0], [.24, .01, .29]); nghien(K.o([0, .008, 0])); K.o([.17, 0, .03], .3).hop('go', .42, [0, .006, 0], [.05, .012, .14]).hop('gom', .07, [0, .02, 0], [.024, .014, .1]).hop('vang', .7, [0, .0275, .01], [.012, .001, .05]); }, { ds: .4, bam: [.07, .03, 0], views: [{ az: .5, el: .55 }, { az: 0, el: .25, nhan: 'trước' }, { az: .2, el: 1.1, nhan: 'lòng nghiên' }] });
