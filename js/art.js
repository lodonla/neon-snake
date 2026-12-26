(() => {
  'use strict';
  const palette = {
    m: '#52f7ae', t: '#16be9d', l: '#bdffe3', k: '#0c1531', w: '#fff9f6',
    p: '#af87ff', v: '#7956ee', i: '#e2cbff', b: '#6dafff', a: '#63ebff',
    y: '#ffdb56', o: '#ff9848', h: '#fff5ad', r: '#ff516b', d: '#cc2858'
  };
  const pictures = {
    logo: [
      '........mmmmmmm....',
      '.......mllllllmm...',
      '......mlmmmmmmmm...',
      '......mtmmmmkkmm...',
      '......mmmmtmkkmm.rr',
      '......mmttmmmmmmrr.',
      '......mmt.tttttt.rr',
      '...mmmmmt..........',
      '..mllllllmm........',
      '..mmmmmmmmmt.......',
      '..ttttttmmmt.......',
      'm......tmmmt.......',
      'mmllllmmmmt........',
      '.mmmmmmmmt.........',
      '..ttttttt..........'
    ],
    gem: [
      '...mmmmmmmm...', '..mllmllmllm..', '.mlmmmllmmmml.', 'mlttmmllmmttlm',
      'lmmmllllllmmml', '.mtmmllmlmmtm.', '..mtmmlmmmtt..', '...mtmmlmtt...',
      '....mtmmtt....', '.....tmmt.....', '......tt......'
    ],
    crown: [
      '......yy......', '.....yhhy.....', 'yy...yyyy...yy',
      'hy..yyyyyy..yh', 'yyy.yyhhyy.yyy', 'yyyyoohhooyyyy', 'oyyyyohhoyyyyo',
      '.yoyyyooyyyoy.', '.yyyyyyyyyyyy.', '.oooooooooooo.', '.hyyyyyyyyyyy.'
    ],
    pad: [
      '..mmmm......mmmm..', '.mllllmmmmmmllllm.', '.mmlmmmmmmmmmmmmt.', 'mmmkmmmmmmmmmmmmmt',
      'mmkkkmmmmmmmmkmmmt', 'mmmkmmmmmmmkmmmmmt', 'mmmmmmmmmmmmmmmmmt', 'mmmmttttttttmmmmmt',
      'mmmt........tmmmmt', 'mmt..........ttmmt', '.t............ttt.'
    ],
    portal: [
      'ppp............ppp','p................p','p....i...........p','.....pp...........',
      '.....ppp..........','..ipppppp..pp..pp.','..iivvvppp.pp..pp.','.....pppp.........',
      '.....ppp..........','.....pp...........','p....v...........p','p................p','ppp............ppp'
    ],
    bolt: [
      '........yyy..','.......yhy...','......yhy....','.....yhy.....','....yhy......',
      '...yhyyyyyyy.','..yyyyyyyyo..','.oooooyyyo...','.....yyyo....','....yyyo.....',
      '...yyo.......','..yyo........','.yo..........','o............'
    ],
    apple: [
      '...........mmm..','.........mmllm..','.......k.mmmt...','.......omtt.....',
      '...rrrr.orrrr...','..rrrrrrrrrrrr..','.rrwwrrrrrrrrrd.','.rwwrrrrrrrrrrd.',
      '.rwwrrrrrrrrrrd.','.rrrrrrrrrrrrrd.','.rrrrrrrrrrrrdd.','..rrrrrrrrrrdd..',
      '..drrrrrrrrrdd..','...drrrrrrrdd...','....ddd..ddd....'
    ],
    freeze: [
      '......a......','...a..a..a...','.a..a.a.a..a.','..a..awa..a..','...aaaaaaa...',
      '.a..awwwa..a.','aaaaawwwaaaaa','.a..awwwa..a.','...aaaaaaa...','..a..awa..a..',
      '.a..a.a.a..a.','...a..a..a...','......a......'
    ],
    shield: [
      '......ii......','....iipppi....','..iipppppppi..','iipppppppppppi','ippppppppppppv',
      'ipppppppppwppv','ippppppppwwppv','ipppwpppwwpppv','.ippwwpwwpppv.','.ipppwwwppppv.',
      '..ipppwppppv..','...ippppppv...','....ippppv....','.....ivvv.....','......vv......'
    ],
    double: [
      '.....oooo.....','...oyyyyyyo...','..oyyyyyyyyo..','.oyyyyyyyyyyo.',
      '.oykkkkyykykyo','oyyyyykyyykyyo','oyykkkkyykykyo','oyykyyyyyyyyyo',
      'oyykkkkyyyyyyo','.oyyyyyyyyyyo.','.oyyyyyyyyyyo.','..oyyyyyyyyo..','...oyyyyyyo...','.....oooo.....'
    ]
  };
  pictures.gold = pictures.apple.map(row => row.replaceAll('r', 'y').replaceAll('d', 'o'));

  function sprite(ctx, name, x, y, size) {
    const pic = pictures[name];
    const unit = size / Math.max(pic.length, pic[0].length);
    const left = x - pic[0].length * unit / 2;
    const top = y - pic.length * unit / 2;
    for (let j = 0; j < pic.length; j++) {
      for (let i = 0; i < pic[j].length; i++) {
        const color = palette[pic[j][i]];
        if (color) {
          ctx.fillStyle = color;
          const x0 = Math.round(left + i * unit), y0 = Math.round(top + j * unit);
          ctx.fillRect(x0, y0, Math.round(left + (i + 1) * unit) - x0, Math.round(top + (j + 1) * unit) - y0);
        }
      }
    }
  }

  const glyph = {
    N: [99,115,123,127,111,103,99], E: [127,96,96,126,96,96,127],
    O: [62,99,99,99,99,99,62], S: [63,96,96,62,3,3,126],
    A: [62,99,99,127,99,99,99], K: [99,102,108,120,108,102,99],
    0: [14,17,19,21,25,17,14], 1: [4,12,4,4,4,4,14],
    2: [30,1,1,14,16,16,31], 3: [30,1,1,14,1,1,30],
    4: [2,6,10,18,31,2,2], 5: [31,16,16,30,1,1,30],
    6: [14,16,16,30,17,17,14], 7: [31,1,2,4,8,8,8],
    8: [14,17,17,14,17,17,14], 9: [14,17,17,15,1,1,14]
  };

  function pixelText(ctx, text, x, y, step, cols, color) {
    ctx.fillStyle = color;
    for (const letter of text) {
      glyph[letter].forEach((row, j) => {
        for (let i = 0; i < cols; i++) {
          if (row & (1 << (cols - 1 - i))) ctx.fillRect(x + i * step, y + j * step, step, step);
        }
      });
      x += (cols + 1) * step;
    }
  }

  function digits(canvas, n, color) {
    const text = String(n).padStart(4, '0');
    if (canvas.dataset.value === text) return;
    canvas.dataset.value = text;
    canvas.setAttribute('aria-label', n);
    canvas.width = (6 * text.length - 1) * 4;
    canvas.height = 28;
    pixelText(canvas.getContext('2d'), text, 0, 0, 4, 5, color);
  }

  function decorate() {
    for (const icon of document.querySelectorAll('[data-icon]')) {
      icon.width = icon.height = 36;
      sprite(icon.getContext('2d'), icon.dataset.icon, 18, 18, 34);
      icon.setAttribute('aria-hidden', 'true');
    }
    const canvas = document.getElementById('brand');
    canvas.width = 358;
    canvas.height = 46;
    const ctx = canvas.getContext('2d');
    sprite(ctx, 'logo', 28.5, 22.5, 57);
    pixelText(ctx, 'NEON', 64, 11, 4, 7, '#8273be');
    pixelText(ctx, 'SNAKE', 202, 11, 4, 7, '#178e87');
    pixelText(ctx, 'NEON', 64, 7, 4, 7, '#f6f2ff');
    pixelText(ctx, 'SNAKE', 202, 7, 4, 7, '#59f7c3');
  }

  // 用固定种子生成同一座像素城市，重绘和窗口缩放不会消耗游戏随机数。
  function skyline() {
    const sky = document.getElementById('sky');
    const w = sky.width = Math.ceil(innerWidth / (innerWidth > 840 ? 3 : 2));
    const h = sky.height = Math.ceil(innerHeight / (innerWidth > 840 ? 3 : 2));
    const ctx = sky.getContext('2d');
    let seed = 591;
    const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    const int = n => Math.floor(random() * n);
    const box = (x, y, width, height, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), width, height);
    };
    const dusk = ctx.createLinearGradient(0, 0, 0, h);
    dusk.addColorStop(0, '#0b0b20');
    dusk.addColorStop(.48, '#121032');
    dusk.addColorStop(.77, '#30215b');
    dusk.addColorStop(.91, '#543275');
    dusk.addColorStop(1, '#161631');
    box(0, 0, w, h, dusk);
    for (let i = 0; i < w * h / 275; i++) {
      const x = int(w), y = int(h * .84);
      const color = ['#6d5797','#686ba0','#8b80ba','#383361','#393566'][int(5)];
      if (random() < .054) {
        box(x - 1, y, 3, 1, color);
        box(x, y - 1, 1, 3, color);
        box(x, y, 1, 1, '#dbd1ff');
      } else box(x, y, 1, 1, color);
    }
    const margin = (innerWidth - document.querySelector('.arcade').offsetWidth) / 2;
    if (margin > 116) {
      const x = Math.floor(margin / 6);
      const y = Math.floor(h * .205);
      const halo = ctx.createRadialGradient(x,y,4,x,y,28);
      halo.addColorStop(0,'#b68bff33');
      halo.addColorStop(1,'#ac7bff00');
      box(x - 28, y - 28, 56, 56, halo);
      for (let i = -8; i <= 8; i++) {
        for (let j = -8; j <= 8; j++) {
          if (i*i + j*j < 63 && (i-3)**2 + (j+3)**2 > 47) box(x+i,y+j,1,1,j < 5 ? '#c6b0ff' : '#a086ef');
        }
      }
    }
    for (let i = 0; i < w / 4; i++) {
      box(int(w), h * (.64 + random() * .22), int(24) + 3, 1 + int(2), '#9263c01c');
    }
    for (let layer = 0; layer < 3; layer++) {
      const tone = ['#2f2355', '#1d193e', '#0e0f27'][layer];
      const lights = [['#624186','#483475'],['#7958ac','#513987','#483c74'],['#594493','#7864b3','#447674','#433979']];
      let x = -4;
      while (x < w) {
        const edge = Math.pow(Math.abs(2 * x / w - 1), 3);
        const height = Math.round((.88 + .6 * random()) * h * (.115 + edge * .16 - layer * .043));
        const width = 5 + int(11) + layer * 3;
        const y = h - height;
        box(x,y,width,height,tone);
        if (random() > .4) box(x + 2, y - 3, width - 4, 3, tone);
        if (random() > .63) {
          const antenna = 4 + int(11);
          box(x+3,y-antenna,1,antenna,tone);
          box(x+3,y-antenna,1,1,'#e880bf');
        }
        if (layer && random() < .3) box(x+1,y,width-2,1,'#7252ae');
        const step = layer === 2 ? 4 : 3;
        for (let u = x+2; u < x+width-1; u += step) {
          for (let v = y+3; v < h; v += 4) {
            if (random() < .37) box(u,v,step-2,2,lights[layer][int(lights[layer].length)]);
          }
        }
        x += width + int(3);
      }
    }
  }

  window.Snake.art = { sprite, digits, decorate, skyline };
})();
