// Qué muestras de VSCO-2-CE (CC0) se usan y cómo se cuecen. Los tonos se miden, no se fían del nombre.
// inst: {dir, files, hz: frecuencia de muestreo final, len: segundos, loop: s de bucle | 0, lp: paso bajo, dec: caída extra}
const S = 'Strings/', W = 'Woodwinds/', B = 'Brass/', P = 'Percussion/', V = 'VSCO 1 Percussion/', M = 'Miscellania Raw/';
const f = (a, pre, post) => a.split(' ').map(x => pre + x + post + '.wav');
export const INST = {
  contrabajo: { files: f('E0_v1 G0_v3 A#0_v1 D1_v1 F#1_v1 A1_v1 C#2_v1 E2_v1', S + 'Solo Contrabass/Pizz/BKCtbss_Pizz_', '_rr1'), hz: 11025, len: 1.1, lp: 3200 },
  tubac: { files: f('A#0 D#1 F1 A#1 D2 F2 A#2', B + 'Tuba/stac/Tuba3_stac_', '_v2_rr1_Sum'), hz: 11025, len: .42 },
  tuba: { files: f('D#1 A#1 D2 F2', B + 'Tuba/sus/Tuba3_sus_', '_v2_rr1_Mid'), hz: 11025, len: 1.5, loop: .7 },
  fagotc: { files: f('F1 A1 C2 E2 G2 C3 E3 G3 C4', W + 'Bassoon/stac/PSBassoon_', '_v2_rr1'), hz: 16000, len: .34 },
  fagot: { files: f('G1 C2 G2 C3 G3 C4', W + 'Bassoon/vib/PSBassoon_', '_v2_1'), hz: 16000, len: 1.7, loop: .9 },
  clarinetec: { files: f('D2 F2 A#2 D3 F3 A#3 D4 F4 A#4 D5', W + 'Clarinet/stac/DCClar_stac_', '_v2_rr1_sum'), hz: 16000, len: .3 },
  clarinete: { files: f('D2 F2 A#2 D3 F3 A#3 D4 F4 A#4 D5', W + 'Clarinet/susLong/DCClar_susLong_', '_v2_rr1_sum'), hz: 16000, len: 1.5, loop: .7 },
  flauta: { files: f('E3 A3 E4 A4 E5', W + 'Flute/susvib/LDFlute_susvib_', '_v1_1'), hz: 16000, len: 1.8, loop: 1 },
  flautac: { files: f('A3 E4 A4 E5', W + 'Flute/stac/LDFlute_stac_', '_v2_rr1'), hz: 16000, len: .32 },
  oboe: { files: f('D3 A#3 F4 A#4', W + 'Oboe/Vib/Oboe_Vib_', '_v1_Main'), hz: 16000, len: 1.6, loop: .8 },
  trompa: { files: [...f('A#1 D2 F2 A2 C3', B + 'F Horn/sus/MOHorn_sus_', '_v2_1'), ...f('D4', B + 'F Horn/sus/MOHorn_sus_', '_v1_1')], hz: 16000, len: 1.6, loop: .7 },
  sordina: { eq: [['pk', 2500, .7, -11], ['pk', 750, .8, 4], ['hs', 3800, .7, -5]], files: f('C3 G#3 D4 A4', B + 'Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_', '_v1_rr1'), hz: 16000, len: 1.4, loop: .6 },
  trompetac: { eq: [['pk', 2600, .7, -5]], files: f('F3 A#3 D4 F4 A4', B + 'Trumpet/stac/Sum_SHTrumpet_stac_', '_v2_rr1'), hz: 16000, len: .32 },
  trombonc: { files: f('F1 A#1 F2 A#2 D3', B + 'Tenor Trombone/stac/tenortbn_stac_', '_v2_rr1'), hz: 16000, len: .42 },
  trombon: { files: f('A#1 D2 C3 D#3', B + 'Tenor Trombone/sus/tenortbn_sus_', '_v2_1'), hz: 16000, len: 1.5, loop: .7 },
  caida: { fix: 1, files: f('D2 F2 A#2', B + 'OldTrombone/Fall/Trombone_Fall_', '_1'), hz: 16000, len: .9 },
  violin: { oct: 0, eq: [['pk', 2900, .7, -7.5], ['hs', 4500, .7, -4]], files: f('G3 E4 A4 E5 A5', S + 'Solo Violin/Arco Vib/LLVln_ArcoVib_', '_f'), hz: 16000, len: 1.7, loop: .9 },
  violinc: { eq: [['pk', 2900, .7, -5]], files: f('A3 E4 A4 E5', S + 'Solo Violin/spic/LLVln_spic_', '_v2_rr1'), hz: 16000, len: .32 },
  violines: { files: f('G2 D3 A3 E4 B4', S + 'Violin Section/susVib/VlnEns_susVib_', '_v1'), hz: 16000, len: 2.1, loop: 1.2 },
  violas: { files: f('C2 G2 D3 A3', S + 'Viola Section/susvib/ViolaEns_susvib_', '_v1_1'), hz: 16000, len: 2.1, loop: 1.2 },
  celos: { files: f('C1 G1 D2 A2 E3', S + 'Cello Section/susvib/susvib_', '_v1_1'), hz: 11025, len: 2.1, loop: 1.2 },
  tremolo: { files: f('D3 A3 E4', S + 'Violin Section/Trem/VlnEns_Trem_', '_v1'), hz: 16000, len: 1.7, loop: 1 },
  violinesc: { files: f('G2 D3 A3 E4 B4', S + 'Violin Section/Spic/VlnEns_Spic_', '_v2_rr1'), hz: 16000, len: .32 },
  celosc: { files: f('C1 G1 D2 A2 E3', S + 'Cello Section/spic/spic_', '_v2_RR1'), hz: 11025, len: .42 },
  pizzi: { files: f('G2 D3 F#3 A3 C4 E4 G4 B4', S + 'Violin Section/Pizz/VlnEns_Pizz_', '_v2_rr1'), hz: 16000, len: .42 },
  pizzibajo: { files: f('C1 G1 D2 A2 E3 B3', S + 'Cello Section/pizzT/pizzT_', '_v2_RR1'), hz: 11025, len: .8 },
  arpa: { oct: 0, files: f('G1_mp D2_mf A2_mf E3_mf B3_mf F4_mf C5_mf G5_mf', S + 'Harp/KSHarp_', ''), hz: 16000, len: 1.3 },
  marimba: { files: f('C2 G2 F3 C4 G4 F5', P + 'Marimba/Marimba_hit_Outrigger_', '_loud_01'), hz: 16000, len: .7 },
  xilo: { files: f('G3 G4 C5 G5 C6', P + 'Xylo/Xylo_Medium_', '_ff_01_far'), hz: 22050, len: .3 },
  glock: { files: f('G4 C5 G5 C6', P + 'Glock/glock_medium_', ''), hz: 22050, len: .9 },
  timbal: { roots: [41.6, 49.5, 54.6], files: f('Timpani1_Hit_v3_rr1 Timpani3_Hit_v3_rr1 Timpani5_Hit_v3_rr1', P + 'Timpani/', '_Sum'), hz: 11025, len: 1.1 },
};
// percusión: nombre → [fichero, hz, duración, ganancia opcional]
const eth = V + 'drums/other/ethnic/giant/', wd = V + 'varWood/', mt = V + 'varMetal/', mi = M + 'Misc 1/';
export const PERC = {
  parche: [eth + 'mallet/EthnicLargeMallet_hit_mf_1.wav', 11025, .7], parche2: [eth + 'hand/EthnicLargeHand_hit_mp_1.wav', 11025, .45], aro: [eth + 'EthnicLargeStick_rimshot_1.wav', 22050, .16], bombo: [V + 'drums/bass/bdrum_muted_mf_1.wav', 11025, .6], gran: [V + 'drums/bass/bdrum_mp_1.wav', 11025, 1.3],
  conga: [P + 'Conga-HitN_v2_rr1_Sum.wav', 16000, .4], tumba: [P + 'Tumba-HitN_v2_rr1_Sum.wav', 16000, .42], quinto: [P + 'Quinto-HitN_v3_rr1_Sum.wav', 16000, .3], dedos: [P + 'Conga-Tap1_v1_rr1_Sum.wav', 16000, .14], bongoa: [V + 'drums/other/Bongos/HighBongo1.wav', 16000, .22], bongob: [V + 'drums/other/Bongos/LowBongo1.wav', 16000, .26],
  claves: [wd + 'claves_mf.wav', 22050, .16], china: [wd + 'wood_click_mp.wav', 22050, .14], china2: [wd + 'wood_click3.wav', 22050, .16], toc: [wd + 'wood_click_pp_1.wav', 22050, .12], logh: [P + 'LogDrumHi_MedM_v2_rr1_Sum.wav', 16000, .34], logl: [P + 'LogDrumLo_MedM_v2_rr1_Sum.wav', 16000, .4],
  shaker: [wd + "Camo's Shaker/shake1.wav", 22050, .13], shaker2: [wd + "Camo's Shaker/shake2.wav", 22050, .13], cabasa: [mt + 'various/cabasa_1.wav', 22050, .2], maraca: [wd + 'maraca3.wav', 22050, .12], guiro: [wd + 'guiro_short.wav', 22050, .16], guirol: [wd + 'guiro_long.wav', 22050, .42], cucharas: [M + 'Misc 2/spoons_fun.wav', 22050, 2.4],
  pandero: [wd + 'tambourine_down_2.wav', 22050, .26], pandero2: [wd + 'tambourine_up_2.wav', 22050, .16], triangulo: [P + 'Triangle6-Hit_v1_rr1_Sum.wav', 22050, .8], triangm: [P + 'Triangle6-HitM_v1_rr1_Sum.wav', 22050, .14], chinchin: [mt + 'various/Fing_Cymb.wav', 22050, .8],
  caja: [P + 'Snare2-taps_v3_rr1_Sum.wav', 22050, .2], caja2: [P + 'Snare2-HitSN_v3_rr1_Sum.wav', 22050, .28], cajaaro: [V + 'drums/snare/OldSnare/snare_rim.wav', 22050, .12], redoble: [P + 'Snare2-rollSN_v1_rr1_Sum.wav', 16000, 1.4],
  plato: [P + 'susCymb1-hit_pp_rr1.wav', 22050, 1.1], platoc: [P + 'cymbal-crashshort_v1.wav', 22050, .6], oleada: [P + 'susCymb1-cresc-Short_v1.wav', 16000, 2.2, -15], cascabel: [mt + 'various/sleighbell1_hit_quiet.wav', 22050, .3],
  cencerro: [P + 'Cowbell1_Hit_v2_rr1_Sum.wav', 16000, .24], agogo: [mt + 'various/agogoBell2_mp_1.wav', 22050, .4], yunque: [P + 'Anvil_Hit1_v1_Sum.wav', 22050, .7], freno: [P + 'BrakeDrum1_Hammer_v1_Sum.wav', 22050, .5], vibraslap: [wd + 'vibraslap4.wav', 16000, 1.1], latigo: [wd + 'slapstick2.wav', 22050, .22], carraca: [P + 'Ratchet1-Crank_v1_rr1_Sum.wav', 16000, .5], flexa: [mt + 'various/flexatone1.wav', 16000, 1.4], cortina: [mt + 'various/bell_tree_scrape1.wav', 22050, 1.6], gong: [mt + 'Gong/gong_smack_light1.wav', 16000, 1.6],
};
// solo para cocer efectos (no van sueltas en el paquete)
export const FX = {
  cristal1: mi + 'glass_break3.wav', cristal2: mi + 'glass_break7.wav', cristal3: mi + 'glass_break5.wav', metal1: mi + 'metal_hit5.wav', metal2: mi + 'metal_hit8.wav', metal3: mi + 'metal_hit11.wav', cadena: mi + 'chain_grind.wav', rasca: mi + 'brick_scrape.wav', rasca2: mi + 'brick_scrape2.wav', burbujas: mi + 'bubbles.wav', burbujas2: mi + 'bubbles4.wav',
  latigo1: wd + 'slapstick1.wav', latigo3: wd + 'slapstick3.wav', palo: wd + 'wood_click_f.wav', palo2: wd + 'wood_click3_loud.wav', carraca2: P + 'Ratchet1-Fast_v1_rr1_Sum.wav', frota: P + 'bassdrum_rub1_v1.wav', bombof: V + 'drums/bass/bdrum_f_1.wav', bombom: V + 'drums/bass/bdrum_muted_ff_1.wav', lata: P + 'Cowbell1_Hit_v3_rr1_Sum.wav', lata2: mt + 'various/brake_mf_1.wav', campana: P + 'TB_hit_C5_v4_rr1.wav', campanag: P + 'TB_hit_C4_v4_rr1.wav', sirena: mi + 'siren2.wav', vibra: P + 'vibraring_v1_rr1.wav', platillo: P + 'susCymb1-hitstick_mp_rr1.wav', parchef: eth + 'mallet/EthnicLargeMallet_hit_ff_1.wav', manof: eth + 'hand/EthnicLargeHand_hit_ff_1.wav', cepillo: eth + 'hand/EthnicLargeHand_brush_1.wav', tubap: M + 'Misc 2/tubaMP.wav', flexal: mt + 'various/flexatone_slap1.wav',
};
export const all = () => [...new Set([...Object.values(INST).flatMap(i => i.files), ...Object.values(PERC).map(p => p[0]), ...Object.values(FX)])];
