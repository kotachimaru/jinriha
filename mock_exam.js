// 腎臓リハビリテーション指導士 模擬試験（50問）
//
// 新しい問題は作らない。questions.js の問題プールから、出題基準ver.1の
// 小項目数に比例した章別配分（MOCK_WEIGHTS）で実行時に抽出する。
//
// 使い方:
//   <script src="questions.js"></script>
//   <script src="mock_exam.js"></script>
//   var exam = buildMockExam();                  // 毎回ちがう50問
//   var exam = buildMockExam({ seed: 12345 });   // 同じ50問を再現したいとき
//   var exam = buildMockExam({ shuffleOptions: false });  // 選択肢は並べ替えない
//
// 返り値は questions.js と同じ形の配列（id/chapter/chapterName/question/
// options/answer/explanation）で、長さは50。answer は1〜5。

// ---- 乱数（seed を与えれば同じ結果を再現できる） ----
function mockRandomSource(seed) {
  var state = seed >>> 0;
  if (state === 0) {
    state = 0x9e3779b9;
  }
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    var t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t = t ^ (t + Math.imul(t ^ (t >>> 7), t | 61));
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mockShuffle(list, rand) {
  var out = list.slice();
  var i, j, tmp;
  for (i = out.length - 1; i > 0; i--) {
    j = Math.floor(rand() * (i + 1));
    tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// ---- 1問の選択肢を並べ替えて answer を付け替える ----
function mockShuffleOptions(question, rand) {
  var correct = question.options[question.answer - 1];
  var others = [];
  var k;
  for (k = 0; k < question.options.length; k++) {
    if (k !== question.answer - 1) {
      others.push(question.options[k]);
    }
  }
  others = mockShuffle(others, rand);

  var target = Math.floor(rand() * question.options.length);
  var newOptions = [];
  var cursor = 0;
  for (k = 0; k < question.options.length; k++) {
    if (k === target) {
      newOptions.push(correct);
    } else {
      newOptions.push(others[cursor]);
      cursor++;
    }
  }

  var copy = {};
  var key;
  for (key in question) {
    if (Object.prototype.hasOwnProperty.call(question, key)) {
      copy[key] = question[key];
    }
  }
  copy.options = newOptions;
  copy.answer = target + 1;
  return copy;
}

// ---- 本体 ----
function buildMockExam(options) {
  var opt = options || {};
  var pool = opt.questions || (typeof QUESTIONS !== 'undefined' ? QUESTIONS : null);
  var weights = opt.weights || (typeof MOCK_WEIGHTS !== 'undefined' ? MOCK_WEIGHTS : null);
  var total = opt.total || (typeof MOCK_TOTAL !== 'undefined' ? MOCK_TOTAL : 50);
  var shuffleOptions = opt.shuffleOptions !== false;

  if (!pool || !pool.length) {
    throw new Error('問題プールが読み込まれていません（questions.js を先に読んでください）');
  }
  if (!weights) {
    throw new Error('MOCK_WEIGHTS が読み込まれていません（questions.js を先に読んでください）');
  }

  var seed = opt.seed;
  if (seed === undefined || seed === null) {
    seed = Math.floor(Math.random() * 4294967296);
  }
  var rand = mockRandomSource(seed);

  // 章ごとに仕分け
  var byChapter = {};
  var i, ch;
  for (i = 0; i < pool.length; i++) {
    ch = String(pool[i].chapter);
    if (!byChapter[ch]) {
      byChapter[ch] = [];
    }
    byChapter[ch].push(pool[i]);
  }

  // 章ごとに配分数だけ抜く。在庫が足りない章があれば不足分を覚えておく
  var picked = [];
  var usedIds = {};
  var shortfall = 0;
  var chapters = Object.keys(weights).sort(function (a, b) {
    return Number(a) - Number(b);
  });
  var want, stock, shuffled, j;
  for (i = 0; i < chapters.length; i++) {
    ch = chapters[i];
    want = weights[ch];
    stock = byChapter[ch] || [];
    if (stock.length < want) {
      shortfall += want - stock.length;
      want = stock.length;
    }
    shuffled = mockShuffle(stock, rand);
    for (j = 0; j < want; j++) {
      picked.push(shuffled[j]);
      usedIds[shuffled[j].id] = true;
    }
  }

  // 不足分と端数は、まだ使っていない問題全体から補う
  var need = total - picked.length;
  if (need > 0) {
    var rest = [];
    for (i = 0; i < pool.length; i++) {
      if (!usedIds[pool[i].id]) {
        rest.push(pool[i]);
      }
    }
    rest = mockShuffle(rest, rand);
    for (i = 0; i < need && i < rest.length; i++) {
      picked.push(rest[i]);
      usedIds[rest[i].id] = true;
    }
  }

  // 出題順をばらす
  picked = mockShuffle(picked, rand);

  var out = [];
  for (i = 0; i < picked.length; i++) {
    if (shuffleOptions) {
      out.push(mockShuffleOptions(picked[i], rand));
    } else {
      out.push(picked[i]);
    }
  }

  out.seed = seed;
  if (shortfall > 0) {
    out.shortfall = shortfall;
  }
  return out;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildMockExam: buildMockExam };
}
