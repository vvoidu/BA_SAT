'use strict'

const CHOICE_NUMBERS = '①②③④⑤';
var S = {
  langs : [ "ko", "en" ],
  lang : 'en',
  choices : {},
};

// ── Translations ─────────────────────────────────────────────
function applyTranslation(root = document) {
  root.querySelectorAll('[loc_key]').forEach(function(node) {
    let loc_key = node.getAttribute('loc_key');
    let str = S.strtable[S.lang][loc_key];
    if (str === undefined)
      str = `<span style="color: #A80000;">LOCSTR ERROR: KEY "${
          node.getAttribute('loc_key')}"</span>`;
    // Concatenate long strings stored as arrays.
    if (Array.isArray(str)) {
      str = str.join('\n');
    }
    // Sue me.
    switch (S.lang) {
    case "ko":
      str = str.replaceAll('#1#', '㉠');
      str = str.replaceAll('#2#', '㉡');
      str = str.replaceAll('#3#', '㉢');
      break;
    case "en":
      str = str.replaceAll('#1#', 'Ⓐ');
      str = str.replaceAll('#2#', 'Ⓑ');
      str = str.replaceAll('#3#', 'Ⓒ');
      break;
    }

    node.innerHTML = str;
  });
}

async function init() {
  try {
    const res = await Promise.all([
      fetch('strings.json'),
      fetch('problems.json'),
    ]);
    let [strtable, problems] = await Promise.all(res.map(res => res.json()));

    // Parse problems
    const prob_list = document.getElementById("problem_list");
    problems.forEach((problem, pnum) => {
      if (problem["ko"]) {
        pnum = pnum + 1; // Shift to 1-based indexing
        S.langs.forEach(lang => {
          strtable[lang][`p${pnum}_problem`] = problem[lang]["problem"];
          for (let i = 0; i < 5; i++) {
            strtable[lang][`p${pnum}_choice${i}`] = problem[lang]["choices"][i];
          }
        });
        S.strtable = strtable;

        const p = document.createElement("div");
        // lol
        p.innerHTML = `<div class="problem" pnum=${pnum}>
      <span class="pnum">${pnum}.</span>
      <span loc_key="p${pnum}_problem"></span>
      <div class="choices">
        <button class="choice"><span loc_key="p${pnum}_choice0"></span></button>
        <button class="choice"><span loc_key="p${pnum}_choice1"></span></button>
        <button class="choice"><span loc_key="p${pnum}_choice2"></span></button>
        <button class="choice"><span loc_key="p${pnum}_choice3"></span></button>
        <button class="choice"><span loc_key="p${pnum}_choice4"></span></button>
      </div>
      </div>`;

        prob_list.appendChild(p);
      }
    });
    _init();
  } catch (err) {
    console.log(err);
  }
}

function _init() {
  switch (new Intl.Locale(navigator.language).language) {
  case 'ko':
    S.lang = 'ko';
    break;
  default:
    S.lang = 'en';
    break;
  }

  const problems = document.querySelectorAll('.problem');
  problems.forEach(problem => {
    const pnum = problem.getAttribute('pnum');
    problem.id = `problem-${pnum}`;
    S.choices[pnum] = null;

    const choicesNode = problem.querySelector('.choices');
    const rawItems = choicesNode.querySelectorAll('.choice');
    for (let i = 0; i < 5; i++) {
      let item = rawItems[i];
      item.innerHTML = CHOICE_NUMBERS[i] + ' ' + item.innerHTML;
      item.addEventListener('click', function() {
        selectAnswer(pnum, i);
        localStorage.setItem('choices', JSON.stringify(S.choices));
      });
      item.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
          selectAnswer(pnum, i);
          localStorage.setItem('choices', JSON.stringify(S.choices));
        }
      });
      item.setAttribute('tabindex', 0);
    }
  });

  buildSidebar(S.choices);

  const lang_selectors = document.querySelectorAll('.lang-selector');
  lang_selectors.forEach(lang_selector => {
    lang_selector.addEventListener('click', function() {
      const lang = this.getAttribute('lang');
      S.lang = lang;
      localStorage.setItem('lang', S.lang);
      applyTranslation();
    });
  });

  S.lang = localStorage.getItem('lang') ?? 'en';
  applyTranslation();

  const choices_str = localStorage.getItem('choices');
  S.choices = choices_str ? JSON.parse(choices_str) : {};
  for (const pnum in S.choices) {
    selectAnswer(pnum, S.choices[pnum], true);
  }
}

function selectAnswer(pnum, choice_idx, init = false) {
  const problem = document.querySelector(`[pnum="${pnum}"]`);
  const choices = problem.querySelectorAll('.choice');
  const sidebar_selection =
      document.getElementById(`sidebar-p${pnum}-selection`);

  const prev = S.choices[pnum];
  if (!init && prev === choice_idx) {
    choices[choice_idx].classList.remove('selected');
    delete S.choices[pnum];
    sidebar_selection.innerHTML = '';
  } else {
    S.choices[pnum] = choice_idx;
    choices.forEach(
        (el, i) => { el.classList.toggle('selected', i === choice_idx); });
    sidebar_selection.innerHTML = CHOICE_NUMBERS[choice_idx];
  }
}

function buildSidebar(choices) {
  const list = document.getElementById('sidebar-list');
  const problems = document.querySelectorAll('[pnum]');

  list.innerHTML = '';

  problems.forEach(problem => {
    const pnum = problem.getAttribute('pnum');
    const item = document.createElement('button');
    item.classList.add('sidebar-item');
    item.id = `sidebar-p${pnum}`;
    item.addEventListener(
        'click',
        () => {document.querySelector(`[pnum="${pnum}"]`)
                   .scrollIntoView({behavior : 'smooth', block : 'start'})});
    list.appendChild(item);

    const problem_number = document.createElement('span');
    problem_number.className = 'sidebar-pnum';
    problem_number.id = `sidebar-p${pnum}-pnum`;
    problem_number.textContent = pnum;
    item.appendChild(problem_number);

    const selection = document.createElement('span');
    selection.id = `sidebar-p${pnum}-selection`;
    item.appendChild(selection);
  });
}

init();
