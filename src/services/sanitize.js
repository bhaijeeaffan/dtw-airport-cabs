const { filterXSS } = require('xss');

const safeTags = {
  a: ['href', 'title', 'rel'],
  b: [],
  blockquote: [],
  br: [],
  em: [],
  figcaption: [],
  figure: [],
  h1: [],
  h2: [],
  h3: [],
  h4: [],
  hr: [],
  i: [],
  img: ['src', 'alt', 'width', 'height', 'loading'],
  li: [],
  ol: [],
  p: [],
  strong: [],
  ul: []
};

function sanitizeMarkup(input) {
  return filterXSS(input, {
    whiteList: safeTags,
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style']
  });
}

function toPlainText(input) {
  return filterXSS(input, {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style']
  }).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

module.exports = { sanitizeMarkup, toPlainText };
