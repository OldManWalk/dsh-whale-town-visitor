window.__ModuleLoader__.load({id: 'dsh-whale-travel', factory: require => {
  var module = {exports: {}}
  var exports = module.exports
  Object.defineProperty(exports, Symbol.toStringTag, {value: 'Module'})
  const React = require('react')
  const {SettingsFormModel, SettingsForm, Switch, Button} = require('@deepseek-ai/dsh-client-ui-primitives')
  const h = React.createElement
  const characters = [
    ['V003', 'V003 · 紫衣棕发'], ['V008', 'V008 · 青衣浅棕发'], ['V013', 'V013 · 绿衣浅棕发'],
    ['V018', 'V018 · 橘衣浅发'], ['V027', 'V027 · 紫衣棕发'], ['V033', 'V033 · 蓝衣灰紫发'],
    ['V039', 'V039 · 蓝衣灰紫发'], ['V046', 'V046 · 粉衣浅发（默认）'], ['V051', 'V051 · 紫衣橄榄发'],
    ['V056', 'V056 · 青衣深蓝发'], ['V064', 'V064 · 青衣棕发'], ['V072', 'V072 · 青衣浅棕发'],
    ['V078', 'V078 · 粉衣浅棕发'], ['V083', 'V083 · 紫衣浅发'], ['V094', 'V094 · 粉衣棕发'],
    ['V098', 'V098 · 橘衣灰紫发'], ['V103', 'V103 · 蓝衣灰紫发'], ['V108', 'V108 · 金衣浅发'],
    ['V112', 'V112 · 青衣橄榄发'], ['V121', 'V121 · 蓝衣深蓝发'],
  ]

  class WhaleSettingsForm {
    constructor(scope) {
      this.form = new SettingsFormModel(scope, [
        {
          field: 'includeQRCodes',
          format: value => value === true ? 'true' : 'false',
          parse: text => text === 'true' ? {kind: 'set', value: true} : text === 'false' ? {kind: 'set', value: false} : undefined,
        },
        {
          field: 'characterId',
          format: value => String(value ?? 'V046'),
          parse: text => ({kind: 'set', value: text}),
        },
        {
          field: 'customCharacterData',
          format: value => String(value ?? ''),
          parse: text => ({kind: 'set', value: text}),
        },
      ])
      this.state = this.form.bind(() => ({
        ...this.form.shell(),
        includeQRCodes: this.form.field('includeQRCodes'),
        characterId: this.form.field('characterId'),
        customCharacterData: this.form.field('customCharacterData'),
      }))
    }

    inject() {
      return {hooks: {whaleForm: this.state}, ...this.form.actions()}
    }

    dispose() {
      this.form.dispose()
    }
  }

  function WhaleSettings(props) {
    if (props.view === 'summary') return '镇民小人、二维码和自定义像素画设置'
    const state = props.useWhaleForm(value => value)
    const fileInput = React.useRef(null)
    const [error, setError] = React.useState('')
    const disabled = !state.writable || state.saving
    const custom = Boolean(state.customCharacterData.text)
    const labels = {unavailable: '设置暂不可用', readOnly: '当前为只读', saveFailed: '保存失败，请重试', save: '保存设置', saving: '正在保存…'}

    async function selectFile(event) {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      setError('')
      try {
        if (file.size > 512 * 1024) throw new Error('请选择不超过 512 KB 的 PNG 像素画。')
        const bytes = new Uint8Array(await file.arrayBuffer())
        const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
        if (bytes.length < 8 || !signature.every((value, index) => bytes[index] === value)) throw new Error('文件必须是有效的 PNG 图片。')
        let binary = ''
        for (let offset = 0; offset < bytes.length; offset += 8192) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
        }
        props.edit('customCharacterData', `data:image/png;base64,${btoa(binary)}`)
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : '图片读取失败，请换一张 PNG。')
      }
    }

    return h(SettingsForm, {labels, state, onSave: props.save, onDiscard: props.discard},
      h('div', {style: {display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 680}},
        h('div', {style: {display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16}},
          h('div', null,
            h('div', {style: {fontWeight: 600}}, '生成明信片时包含二维码'),
            h('p', {style: {margin: '6px 0 0', opacity: 0.72}}, '关闭后，之后生成的明信片默认不带 Toy 和直播间二维码；单次调用仍可覆盖。')),
          h(Switch, {
            checked: state.includeQRCodes.text === 'true',
            disabled,
            label: '包含二维码',
            onChange: next => props.edit('includeQRCodes', next ? 'true' : 'false'),
          })),
        h('div', null,
          h('label', {htmlFor: 'whale-character', style: {display: 'block', fontWeight: 600, marginBottom: 8}}, '默认镇民小人'),
          h('select', {
            id: 'whale-character',
            value: state.characterId.text,
            disabled: disabled || custom,
            onChange: event => props.edit('characterId', event.target.value),
            style: {width: '100%', padding: '8px 10px', font: 'inherit'},
          }, characters.map(([id, label]) => h('option', {key: id, value: id}, label))),
          h('p', {style: {margin: '8px 0 0', opacity: 0.72}}, '默认 V046，选择后每天保持一致，不随日期变化。')),
        h('div', {style: {borderTop: '1px solid rgba(128,128,128,.25)', paddingTop: 18}},
          h('div', {style: {fontWeight: 600}}, '自定义像素小人'),
          h('p', {style: {margin: '8px 0', opacity: 0.72}}, '选择本机透明 PNG，推荐 24×26、48×52 或 96×104。文件不超过 512 KB，只保存到本机插件偏好，不上传。'),
          h('input', {ref: fileInput, type: 'file', accept: 'image/png', onChange: selectFile, style: {display: 'none'}}),
          h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center'}},
            h(Button, {disabled, onClick: () => fileInput.current?.click()}, custom ? '重新选择 PNG' : '选择像素 PNG'),
            h(Button, {
              disabled,
              onClick: () => {
                props.edit('characterId', 'V046')
                props.edit('customCharacterData', '')
                setError('')
              },
            }, '恢复默认 V046')),
          custom && h('div', {style: {display: 'flex', alignItems: 'center', gap: 14, marginTop: 14}},
            h('img', {src: state.customCharacterData.text, alt: '自定义像素小人预览', width: 96, height: 104, style: {imageRendering: 'pixelated', objectFit: 'contain', background: '#e8eee9', borderRadius: 8}}),
            h('span', null, '保存设置后，之后的明信片使用这张图片。')),
          !custom && h('p', {style: {margin: '12px 0 0', opacity: 0.72}}, `当前使用内置 ${state.characterId.text}。`),
          error && h('p', {role: 'alert', style: {color: '#b4443c', margin: '10px 0 0'}}, error)),
        h('p', {style: {margin: 0, opacity: 0.72}}, '修改先保留为草稿，点击“保存设置”后生效。图片和选项不会写入 Toy、ECS、直播或游戏存档。'),
      ))
  }

  const inject = ['slots', 'remote', 'configForms']
  function apply(ctx) {
    const settings = new WhaleSettingsForm(ctx.configForms.get('whale-travel'))
    ctx.effect(() => () => settings.dispose(), 'whale-travel: settings form')
    ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
      name: 'plugins.row.config',
      key: 'dsh-whale-travel#whale-travel',
      inject: () => settings.inject(),
    }, WhaleSettings))
  }

  exports.apply = apply
  exports.inject = inject
  return module.exports
}})
