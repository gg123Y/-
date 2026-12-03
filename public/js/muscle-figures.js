import { svg } from './ui.js';

const silhouette = 'M65 6 C50 6 46 20 50 34 Q52 46 57 49 L55 58 Q42 59 29 66 Q18 74 17 95 L13 130 L5 164 Q2 175 9 180 Q15 182 19 170 L30 140 L38 107 Q45 132 41 147 Q34 170 37 191 L43 223 Q38 241 44 259 L46 276 Q33 283 36 288 Q47 292 57 288 L60 264 L63 224 L65 189 L67 224 L70 264 L73 288 Q83 292 94 288 Q97 283 84 276 L86 259 Q92 241 87 223 L93 191 Q96 170 89 147 Q85 132 92 107 L100 140 L111 170 Q115 182 121 180 Q128 175 125 164 L117 130 L113 95 Q112 74 101 66 Q88 59 75 58 L73 49 Q78 46 80 34 C84 20 80 6 65 6Z';

const shoulder = 'M40 65 Q23 68 21 91 Q27 94 36 88 Q40 80 40 65Z';
const shin = 'M46 224 Q54 218 60 225 L57 260 Q55 275 49 273 L47 257 Q42 239 46 224Z';
const front = {
  shoulders: [shoulder],
  chest: ['M44 65 Q54 65 62 70 L62 94 Q50 98 40 90 Q44 78 44 65Z'],
  biceps: ['M21 96 Q28 98 36 92 Q36 109 30 125 Q24 131 19 125Z'],
  abs: ['M43 97 Q55 102 63 98 L63 151 Q56 153 46 145 Q49 124 43 97Z'],
  legs: ['M46 152 Q55 158 63 170 L60 216 Q53 222 45 217 L40 189 Q37 169 46 152Z', shin]
};
const back = {
  shoulders: [shoulder],
  back: ['M44 65 Q55 62 63 60 L63 145 Q55 146 46 141 Q48 126 41 104 Q38 94 42 88Z'],
  triceps: ['M21 96 Q29 97 36 91 Q36 111 30 126 Q22 134 18 125Z'],
  glutes: ['M46 147 Q55 152 63 150 L63 174 Q52 182 40 175 Q40 158 46 147Z'],
  legs: ['M41 181 Q53 186 63 179 L60 216 Q53 221 45 217 Q40 194 41 181Z', shin]
};

export function muscleFigure(side, label) {
  const figure = svg('svg', { viewBox: '0 0 130 296', role: 'group', 'aria-label': label });
  figure.append(svg('path', { d: silhouette, class: 'muscle-silhouette', 'aria-hidden': 'true' }));
  for (const [slug, shapes] of Object.entries(side === 'front' ? front : back)) {
    const area = svg('g', { 'data-muscle': slug, class: 'muscle-area', 'aria-hidden': 'true' });
    for (const d of shapes) {
      area.append(svg('path', { d }), svg('path', { d, transform: 'translate(130 0) scale(-1 1)' }));
    }
    figure.append(area);
  }
  return figure;
}
