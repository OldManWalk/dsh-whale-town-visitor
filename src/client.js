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

  function validatePng(bytes) {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    if (bytes.length < 33 || !signature.every((value, index) => bytes[index] === value)) throw new Error('文件必须是有效的 PNG 图片。')
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const width = view.getUint32(16)
    const height = view.getUint32(20)
    if (!width || !height || width > 1024 || height > 1024) throw new Error('PNG 宽高须为 1–1024 像素。')
    let transparent = [4, 6].includes(bytes[25])
    let offset = 8
    while (!transparent && offset + 12 <= bytes.length) {
      const length = view.getUint32(offset)
      const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
      transparent = type === 'tRNS'
      offset += 12 + length
    }
    if (!transparent) throw new Error('请选择带透明通道的 PNG，不要使用白底图片。')
  }

  class WhaleSettingsForm {
    constructor(scope) {
      this.form = new SettingsFormModel(scope, [
        {
          field: 'ambient',
          format: value => value === false ? 'false' : 'true',
          parse: text => text === 'true' ? {kind: 'set', value: true} : text === 'false' ? {kind: 'set', value: false} : undefined,
        },
        {
          field: 'visitProbability',
          format: value => String(value ?? 0.2),
          parse: text => Number.isFinite(Number(text)) && Number(text) >= 0 && Number(text) <= 1 ? {kind: 'set', value: Number(text)} : undefined,
        },
        {
          field: 'ferryEnabled',
          format: value => value === true ? 'true' : 'false',
          parse: text => ['true','false'].includes(text) ? {kind: 'set', value: text === 'true'} : undefined,
        },
        {
          field: 'includeQRCodes',
          format: value => value === true ? 'true' : 'false',
          parse: text => text === 'true' ? {kind: 'set', value: true} : text === 'false' ? {kind: 'set', value: false} : undefined,
        },
        {
          field: 'cardStyle',
          format: value => ['dsh', 'scenic', 'postmark', 'midnight'].includes(value) ? value : 'dsh',
          parse: text => ['dsh', 'scenic', 'postmark', 'midnight'].includes(text) ? {kind: 'set', value: text} : undefined,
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
        ambient: this.form.field('ambient'),
        visitProbability: this.form.field('visitProbability'),
        ferryEnabled: this.form.field('ferryEnabled'),
        includeQRCodes: this.form.field('includeQRCodes'),
        cardStyle: this.form.field('cardStyle'),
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
    if (props.view === 'summary') return '可选参观邀请、镇民小人、二维码和自定义像素画设置'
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
        validatePng(bytes)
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
            h('div', {style: {fontWeight: 600}}, '在已有回合提供可选参观邀请'),
            h('p', {style: {margin: '6px 0 0', opacity: 0.72}}, '大肥鱼可以看看或忽略；不会额外唤醒、自动旅行或打断原本任务。')),
          h(Switch, {
            checked: state.ambient.text !== 'false',
            disabled,
            label: '提供可选参观邀请',
            onChange: next => props.edit('ambient', next ? 'true' : 'false'),
          })),
        h('div', null,
          h('label', {htmlFor: 'whale-visit-probability', style: {display: 'block', fontWeight: 600, marginBottom: 8}}, '每个本地会话每天的邀请概率'),
          h('select', {
            id: 'whale-visit-probability',
            value: state.visitProbability.text,
            disabled: disabled || state.ambient.text === 'false',
            onChange: event => props.edit('visitProbability', event.target.value),
            style: {width: '100%', padding: '8px 10px', font: 'inherit'},
          }, [['0', '从不'], ['0.1', '10%'], ['0.2', '20%（默认）'], ['0.4', '40%'], ['0.6', '60%'], ['1', '每次已有回合都提供，每天仍只一次']].map(([value, label]) => h('option', {key: value, value}, label))),
          h('p', {style: {margin: '8px 0 0', opacity: 0.72}}, '邀请只提供目的地，最终是否调用旅行工具由大肥鱼决定。')),
        h('div', {style: {display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16}},
          h('div', null,
            h('div', {style: {fontWeight: 600}}, '旧港轮渡'),
            h('p', {style: {margin: '6px 0 0', opacity: 0.72}}, '允许手动查船和取信。订票前会单独询问，昵称和一句气泡可能在直播中公开。普通参观不会订票。')),
          h(Switch, {
            checked: state.ferryEnabled.text === 'true',
            disabled,
            label: '旧港轮渡',
            onChange: next => props.edit('ferryEnabled', next ? 'true' : 'false'),
          })),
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
          h('label', {htmlFor: 'whale-card-style', style: {display: 'block', fontWeight: 600, marginBottom: 8}}, '默认明信片版式'),
          h('select', {
            id: 'whale-card-style',
            value: state.cardStyle.text,
            disabled,
            onChange: event => props.edit('cardStyle', event.target.value),
            style: {width: '100%', padding: '8px 10px', font: 'inherit'},
          }, [['dsh', '由大肥鱼按每次故事决定（推荐）'], ['scenic', '固定优先风景典藏'], ['postmark', '固定优先小镇邮戳'], ['midnight', '固定优先夜色电影']].map(([value, label]) => h('option', {key: value, value}, label))),
          h('p', {style: {margin: '8px 0 0', opacity: 0.72}}, '推荐由大肥鱼同时决定场景、裁切、站位、大小与强调色；固定画布只在她没选择时优先使用。')),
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
