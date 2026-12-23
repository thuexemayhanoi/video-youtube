"""Sinh cues.json cho 40 đoạn nhạc O01–O40 (ACE-Step 1.5, chạy trên GitHub Actions). python3 build_cues.py"""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
NEG = "traditional Chinese instruments, acoustic, cinematic film score, clean recording, instrumental, no vocals"
# mã | nhóm | tên | bpm | giọng | giây | mô tả
R = """
O01|bi-an|Vách đá Thanh Khâu|58|D minor|96|sparse guqin harmonics over a low bowed drone, distant xiao flute sighs, long silences, uneasy mountain night
O02|bi-an|Giếng khóa|54|C minor|90|deep detuned guqin slides, slow water-like zheng tremolo, bass drum heartbeat far away, claustrophobic suspense
O03|bi-an|Dấu chân trên thềm|66|E minor|90|muted pipa plucks in irregular steps, woodblock taps, thin erhu harmonics, creeping curiosity
O04|bi-an|Màn sương gọi tên|60|A minor|96|breathy xiao flute calling and answering itself, glassy zheng, soft gong swells, ghostly fog
O05|bi-an|Mặt nạ sau sạp|72|G minor|84|plucked liuqin ostinato, dry hand drum, whispering dizi trills, market at midnight, tension rising
O06|bi-an|Kho kiếm|64|B minor|90|metallic bowed gong scrapes, low erhu tremolo, single guqin strikes like blades, cold suspense
O07|bi-an|Lớp da tranh|56|F minor|90|slow sanxian motif, dissonant erhu glides, brushed cymbal, horror undertone, restrained
O08|bi-an|Chữ tan trong mực|62|D minor|96|guqin and yangqin ripples, sub bass drone, slow evolving mystery, ink dissolving in water
O09|hung-trang|Rồng rời vực|96|D minor|90|thundering dagu war drums, soaring suona melody, low brass-like sheng chords, epic ascent
O10|hung-trang|Cổng Long Môn|108|G major|90|fast drums and zheng glissandi like a waterfall, heroic dizi theme, triumphant leap
O11|hung-trang|Bốn cửa thành|88|A minor|96|marching tanggu drums, unison erhu ensemble, sheng organ chords, noble guardians
O12|hung-trang|Cánh mang mưa|100|C major|90|rolling timpani-like dagu, sweeping zheng, wide erhu section melody, storm turning to hope
O13|hung-trang|Mặt trời trở lại|92|F major|84|bright suona and dizi fanfare, big drums, cymbals, radiant dawn
O14|hung-trang|Núi Côn Lôn|80|E minor|96|slow monumental drums, deep male-like horn drones, guqin low octave theme, vast sacred mountain
O15|buon|Hạc rời bến|60|A minor|96|solo erhu lament with gentle guqin accompaniment, tender and grieving
O16|buon|Đá ném xuống biển|64|D minor|90|lonely xiao flute melody over slow zheng arpeggios like waves, endless sorrow
O17|buon|Lời hứa bên cầu|66|E minor|90|duet of erhu and pipa, rain-like plucks, farewell of lovers
O18|buon|Đèn vừa tắt|56|G minor|90|solo guqin, sparse and intimate, last light fading, regret
O19|buon|Tên bị quên|60|C minor|90|low zhonghu cello-like solo, soft bell tones, remembrance
O20|hanh-trinh|Đường lên Thanh Khâu|92|G major|90|walking zheng pattern, light hand drum, wandering dizi melody, travel through mountains
O21|hanh-trinh|Qua sa mạc|84|D minor|96|camel-pace frame drum, rubab-like sanxian, long erhu line, endless dunes
O22|hanh-trinh|Thuyền xuôi dòng|88|C major|90|flowing yangqin and zheng, calm dizi, gentle river journey
O23|hanh-trinh|Đêm vượt đèo|96|A minor|84|pulsing pipa ostinato, soft drums, determined xiao theme, urgent night travel
O24|cung-dinh|Lễ sáng triều|72|F major|90|stately bianzhong bronze bells, sheng chords, slow court drum, solemn royal ceremony
O25|cung-dinh|Yến tiệc|96|D major|84|elegant pipa and dizi dance, light percussion, court banquet
O26|cung-dinh|Điện xử án|66|G minor|90|stern drum strokes, low sheng cluster, guqin single notes, judgement hall
O27|cung-dinh|Phượng đáp mái vàng|76|G major|90|graceful zheng and xiao duet, bronze bells, auspicious refined ritual
O28|giao-tranh|Vuốt và kiếm|138|E minor|84|furious pipa strumming, battle drums, clashing cymbals, sharp erhu stabs, duel
O29|giao-tranh|Sấm sông Hoài|126|D minor|84|pounding dagu ensemble, low growling suona, chains-like metal percussion, water monster battle
O30|giao-tranh|Lửa trên núi|132|A minor|84|driving drums, fast zheng runs, wild suona, volcanic fight
O31|giao-tranh|Đàn chim chín đầu|144|C minor|84|frantic dizi flutter, racing woodblocks, drums and gongs, aerial chase
O32|huyen-ao|Cung trăng|60|D major|96|shimmering yangqin, celestial xiao, soft bells, weightless moonlight
O33|huyen-ao|Biển mây|66|A major|90|airy sheng pads, floating zheng harmonics, distant flute, above the clouds
O34|huyen-ao|Sao nối hình rồng|70|E minor|96|twinkling high zheng and glockenspiel-like bells, slow erhu melody, constellations awakening
O35|lang-que|Khói bếp chiều|84|G major|84|warm dizi folk tune, soft ruan strum, peaceful village evening
O36|lang-que|Phiên chợ sớm|104|D major|84|cheerful bangdi flute, yangqin, light woodblock, lively village market
O37|lang-que|Ruộng sau mưa|76|C major|90|gentle ruan and erhu, calm rain drops zheng, content countryside
O38|ket-phim|Câu chuyện khép lại|72|D major|90|warm erhu theme with zheng and soft drums, bittersweet closing titles
O39|ket-phim|Còn lại dấu mực|64|A minor|96|reflective guqin with xiao, slow fade of ink, thoughtful ending
O40|ket-phim|Ngọn đèn truyền tay|80|G major|90|hopeful dizi and erhu duet, growing ensemble, gentle uplifting finale
"""
VI = {'bi-an': 'Bí ẩn và hồi hộp', 'hung-trang': 'Hùng tráng', 'buon': 'Buồn', 'hanh-trinh': 'Hành trình', 'cung-dinh': 'Cung đình và lễ nghi', 'giao-tranh': 'Giao tranh', 'huyen-ao': 'Huyền ảo', 'lang-que': 'Làng quê yên bình', 'ket-phim': 'Kết phim'}
LAI = {'O05': 7}   # bài phải tạo lại → đổi hạt giống
BO = {'O09': [43, 54], 'O12': [70, 81]}   # đoạn hẫng (giây) trong bản ở Release; lay_nhac.py cắt khi tải về
out = []
for i, l in enumerate(x for x in R.strip().splitlines()):
    m, g, t, bpm, key, d, cap = l.split('|')
    out.append(dict(name=m, title=t, mood=g, mood_vi=VI[g], caption=f"{cap}, {NEG}", bpm=int(bpm), key=key, seed=8100 + i * 17 + LAI.get(m, 0), dur=int(d) + 6, file=f"{m}.ogg",
                    release="linh-thu-nhac-v1", license="Tạo mới bằng ACE-Step 1.5 (MIT); không dùng bản ghi có bản quyền", **({"bo": BO[m]} if m in BO else {})))
json.dump(out, open(f'{H}/cues.json', 'w'), ensure_ascii=False, indent=1); print(len(out))
