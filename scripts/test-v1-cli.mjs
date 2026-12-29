// 0.8.2 transport regression adapter, invoked only with the original mocked transport.
import {ferryCommand} from '../src/ferry-cli.js'
import {readSettings,localScope} from '../src/skill-settings.js'
if(!process.execArgv.includes('--import'))throw new Error('synthetic v1 transport required')
const prefs=await readSettings()
await ferryCommand(process.argv.slice(2),localScope,prefs.cardStyle,prefs.includeQRCodes)
