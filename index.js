const np = require('number-precision')

function padding(value, list) {
  // Only split top-level ratios. A slash inside calc() belongs to the expression.
  const input = value.replace(/^(['"])(.*)\1$/, '$2').trim()
  if (/^[/|:]|[/|:]\s*[/|:]/.test(input)) return
  const parts = list.split(input, ['/', ':', '|'], true)
  const [width, height = '1'] = parts
  const number = /^(?:\d+|\d*\.\d+)$/
  const valid = part => number.test(part) ? Number(part) > 0 : /^(?:calc|var)\([\s\S]*\)$/i.test(part)
  if (parts.length > 2 || !parts.every(valid)) return

  if (number.test(width) && number.test(height)) {
    return np.times(np.divide(height, width), 100) + '%'
  }
  return height === '1' ? `calc(100% / ${width})` : `calc(100% * ${height} / ${width})`
}

module.exports = () => {
  return {
    postcssPlugin: 'postcss-aspect-ratio-polyfill',
    Declaration: {
      'aspect-ratio': (decl, {Rule, Declaration, list}) => {
        const ratio = padding(decl.value, list)
        if (!ratio) return
        const rule = decl.parent
        const selector = rule.selector
        const beforeRule = new Rule({selector: `${selector}::before`, raws: {after: rule.raws.after, semicolon: rule.raws.semicolon}})
        const afterRule = new Rule({selector: `${selector}::after`, raws: {before: rule.raws.after, after: rule.raws.after, semicolon: rule.raws.semicolon}})

        beforeRule.append([
          new Declaration({prop: 'float', value: 'left', raws: decl.raws}),
          new Declaration({prop: 'padding-top', value: ratio}),
          new Declaration({prop: 'content', value: "''"}),
        ])
        afterRule.append([
          new Declaration({prop: 'display', value: 'block'}),
          new Declaration({prop: 'content', value: "''"}),
          new Declaration({prop: 'clear', value: 'both'}),
        ])
    
        rule.after(afterRule)
        rule.after(beforeRule)
    
        rule.nodes.length === 1 ? rule.remove() : decl.remove()
      },
    },
  }
}

module.exports.postcss = true