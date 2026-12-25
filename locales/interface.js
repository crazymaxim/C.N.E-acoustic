/* Translate the view only. Keep solver inputs, imported data and worker scripts intact. */
((languages) => {
  'use strict';
  const key = 'iris.ui.language';
  let lang = 'uk';
  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(languages, saved)) lang = saved;
  } catch {}
  const originals = new WeakMap();
  const attributes = ['title', 'aria-label', 'placeholder', 'alt', 'aria-description'];
  const skip = 'script,style,textarea,[contenteditable],#make,#model,[translate=no]';
  const phrases = /[А-Яа-яЁё]+(?:[ ,:;!?()«»—–.\- ]+[А-Яа-яЁё]+)*/g;
  const lookup = (s) => {
    const dict = languages[lang].messages;
    if (Object.hasOwn(dict, s)) return dict[s];
    const lower = s.toLowerCase();
    if (Object.hasOwn(dict, lower)) return dict[lower];
    const title = lower[0].toUpperCase() + lower.slice(1);
    if (Object.hasOwn(dict, title)) {
      const value = dict[title];
      return s === s.toUpperCase() ? value.toUpperCase() : value.toLowerCase();
    }
    return null;
  };
  // A rendered line can concatenate several independent labels and calculated values.
  // Prefer full phrases, then consume the longest available run of complete words.
  function fragment(part) {
    const whole = lookup(part);
    if (whole != null) return whole;
    const words = Array.from(part.matchAll(/[А-Яа-яЁё]+/g));
    let result = '', offset = 0;
    for (let i = 0; i < words.length;) {
      const start = words[i].index;
      result += part.slice(offset, start);
      let j = Math.min(words.length, i + 80);
      for (; j > i; j--) {
        const last = words[j - 1];
        const end = last.index + last[0].length;
        const source = part.slice(start, end);
        const value = lookup(source);
        if (value !== null || j === i + 1) {
          result += value ?? source;
          offset = end;
          i = j;
          break;
        }
      }
    }
    return result;
  }
  function localizePart(text) {
    const labels = languages[lang].labels;
    let translated = labels && Object.hasOwn(labels, text)
      ? labels[text] : lang === 'ru' ? text : text.replace(phrases, fragment);
    // Change decimal separators in display text, never input values or exported data.
    if (lang === 'en') translated = translated.replace(/(\d),(?=\d)/g, '$1.');
    // Rebrand display strings only. Keep sample driver names and protocol names.
    return translated.replace(/\bIRIS\b(?! Demo\b| MCP\b|-acoustics)/g, 'C.N.E acoustic');
  }
  function translate(text) {
    if (typeof text !== 'string' || !/[А-Яа-яЁё]|IRIS|\d,\d/.test(text)) return text;
    const driver = document.getElementById('keyNow')?.title;
    if (driver && text.includes(driver)) {
      return text.split(driver).map(localizePart).join(driver);
    }
    return localizePart(text);
  }
  window.irisTranslate = translate;
  document.documentElement.lang = lang;
  for (const name of ['alert', 'confirm', 'prompt']) {
    const native = window[name].bind(window);
    window[name] = (message, ...args) => native(translate(message), ...args);
  }
  for (const name of ['fillText', 'strokeText', 'measureText']) {
    const proto = CanvasRenderingContext2D.prototype;
    const native = proto[name];
    proto[name] = function(text, ...args) {
      return native.call(this, translate(text), ...args);
    };
  }
  function update(node, attr = '') {
    if (attr === 'title' && node.id === 'keyNow') return;
    const current = attr ? node.getAttribute(attr) : node.data;
    const values = originals.get(node) || {};
    const previous = values[attr];
    if (!current || (!previous && !/[А-Яа-яЁё]|IRIS|\d,\d/.test(current))) return;
    const source = previous?.output === current ? previous.source : current;
    // Leave custom titles intact. The wizard generates "<enclosure> · <driver>".
    if (node.parentElement?.id === 'projectName' && source !== 'Сабвуфер 12″' &&
        !source.endsWith(' · ' + document.getElementById('keyNow')?.title)) return;
    const output = translate(source);
    values[attr] = { source, output };
    originals.set(node, values);
    if (output === current) return;
    if (attr) node.setAttribute(attr, output);
    else node.data = output;
  }
  function picker(header) {
    if (header.querySelector('.iris-lang')) return;
    const select = document.createElement('select');
    select.className = 'iris-lang';
    select.setAttribute('translate', 'no');
    for (const code of Object.keys(languages).sort()) {
      const option = new Option(languages[code].short || code.toUpperCase(), code);
      option.title = languages[code].name;
      option.lang = code;
      select.add(option);
    }
    select.onchange = () => {
      lang = select.value;
      document.documentElement.lang = lang;
      try { localStorage.setItem(key, lang) } catch {}
      localizeStyles();
      visit(document.documentElement);
      window.dispatchEvent(new Event('iris-language'));
    };
    header.insertBefore(select, header.querySelector('#iwClose,#theme12'));
    sync(select);
  }
  function localizeStyles() {
    for (const [key, source] of Object.entries({
      view: 'Вид', close: 'Закрыть',
      paste: 'Вставьте таблицу или выберите файл, затем нажмите «Принять». Для следующего замера выберите другой выход.'
    })) {
      const text = translate(source);
      document.documentElement.style.setProperty('--iris-' + key, JSON.stringify(text));
    }
  }
  function sync(select) {
    select.value = lang;
    select.title = translate('Язык интерфейса') + ' · ' + languages[lang].name;
    select.setAttribute('aria-label', translate('Язык интерфейса'));
  }
  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentElement && !node.parentElement.closest(skip)) update(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches('.iris-lang')) return sync(node);
    if (node.matches(skip)) return;
    // HTML uses the label as the form value when an option omits value.
    if (node.matches('option:not([value])')) node.value = node.text;
    if (node.matches('body > header, #iw20 .iwHead')) picker(node);
    for (const name of attributes) if (node.hasAttribute(name)) update(node, name);
    for (const child of node.childNodes) visit(child);
  }
  document.addEventListener('DOMContentLoaded', () => {
    const css = document.createElement('style');
    css.textContent = `
      body > header select.iris-lang,#iw20 .iwHead select.iris-lang {
        display:inline-block; width:66px; min-width:54px; height:32px; padding:0 4px;
        flex:none; border:1px solid #83959a; border-radius:8px;
        font:600 13px system-ui; cursor:pointer; color:inherit; background-color:transparent;
      }
      #iw20 .iwHead select.iris-lang {color:var(--inkw);background:var(--bgw);margin-left:auto}
      html[lang=uk] #dock20 :is(#go20_space,#go20_finish) {font-size:10px}
      html[lang=en] #dock20 #go20_space {font-size:10px}
      @media(max-width:650px) {
        body.app20>header .brand b {font-size:14px; letter-spacing:-.4px}
        body.app20>header .brand svg {width:22px;height:22px}
      }
      .iris-lang option {background:white;color:#18353f}
      @media print {select.iris-lang {display:none!important}}
    `;
    document.head.append(css);
    localizeStyles();
    visit(document.documentElement);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const node = record.target;
        if (!node.isConnected) continue;
        if (record.type === 'attributes') {
          if (!node.closest(skip)) update(node, record.attributeName);
        } else if (record.type === 'characterData') visit(node);
        else for (const child of record.addedNodes) if (child.isConnected) visit(child);
      }
    });
    observer.observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributeFilter: attributes
    });
  });
})(/*LANGUAGES*/);
