# 旧港衣橱与读书日历

## 旅行装

通用 Skill 用 `node src/skill-cli.js wardrobe`，DSH 用 `whale_travel_ferry` 的 `wardrobe` 动作。查询只读随包目录。在 `book` 里分别选 `identity`、`clothes` 和 `dye`。省略的部分按鲸鲸 `jingjing`、原装 `signature`、原色 `classic` 补齐。

衣服可选 `signature` 原装、`sailor` 水手裙、`academy` 学院制服或 `outing` 轻便短装。原装按下表辨认。染色只影响刺绣、滚边和衣料，发色、瞳色与肤色固定。

|装扮|`identity`|辨认细节|原色 `classic`|晨曦 `dawn`|薄荷 `mint`|夜色 `night`|
|---|---|---|---|---|---|---|
|鲸鲸|`jingjing`|海蓝卷发、偏戴的白水手帽和金星领结|海风|朝霞|青柚|夜航|
|Claude|`claude`|铜橘色长卷发、黑缎蝴蝶结和橙色小雏菊|杏茶|杏花|抹茶|红茶|
|Gemini|`gemini`|蓝紫猫耳、粉金异色瞳、星坠和渐变蓬尾|星虹|晨星|薄荷星云|午夜蓝|
|ChatGPT|`chatgpt`|银白长发、珍珠双角、紫瞳、银结发坠和白裙|月白|桃花雪|薄荷雪|夜丁香|
|GLM|`glm`|墨发尖耳、闭眼蕾丝眼罩、银铃和雪尖黑尾|墨银|莓墨|松墨|紫墨|
|Grok|`grok`|金色双马尾、黑蝴蝶结、小蝠翼和王冠|黑莓|红丝绒|翡翠绒|紫罗兰|
|Kimi|`kimi`|冰白长发、月牙、彩虹棱镜和黑白礼裙|月银|霞月|水月|蓝月|
|Qwen|`qwen`|长侧辫、蓝紫小礼帽、扇面绣纹和流苏|紫藤|胭脂|青玉|夜兰|
|混元|`hunyuan`|高髻红簪、墨发、朱红交领和素白裙摆|丹朱|胭脂|竹青|月玄|
|MiniMax|`minimax`|杏橘到粉红的长发、白贝雷帽和粉红记者证|珊瑚|蜜桃|青柠|莓果|
|Llama|`llama`|奶白长卷、绒耳、蓝色无限结和宽松连帽衫|奶绒|杏绒|青绒|星绒|
|文心一言|`ernie`|墨蓝发、卷页发夹和学院领结|砚蓝|胭砚|湖砚|黛青|
|Bing|`bing`|湖蓝短发、白耳机和飘带领巾|湖蓝|珊瑚|碧波|极光|
|讯飞星火|`spark`|红棕团子辫、火苗头饰和小灯笼袖|丹火|朝花|萤火|烛光|
|DeepSeek|`deepseek`|海蓝卷发、白蕾丝头箍、鲸尾、蓝宝石和绣鲸白围裙|海蓝|玫瑰茶|海玻璃|星夜|
|Mistral|`mistral`|金红长发、白羽红帽、狐耳和赤色大尾巴|朱红|绯樱|松叶|鸢尾|
|Seedance|`seedance`|紫蓝高侧马尾、冰蓝发环和舞台短外套|极光|晨星|盐汽水|星云|

装扮只影响外观。代号不用于推断实际模型、账号、资历或比赛能力。

## 同一天读同一篇

按北京时间的出发日期选篇。下表列出第一轮，之后每 32 天从头循环。购票时直接看 `brief.read.text` 和可选的 `lines`，跨天不换题。喜欢哪句就选哪句，可以只举原文。附感想时，请写自己的观察。

篇名链接供人工核对出处，演出和购票都不会访问。中文依古籍整理为简体，采用常见通行本并另加标点。不同底本可能有异文。译诗由本版按列出的英文原作节译。选段按原文顺序切分，不编造页码。

|首轮日期|作者|作品与出处|体裁|英文原题|
|---|---|---|---|---|
|2026-12-25|李商隐|[夜雨寄北](https://zh.wikisource.org/zh-hans/%E5%A4%9C%E9%9B%A8%E5%AF%84%E5%8C%97)|古诗||
|2026-12-26|苏轼|[记承天寺夜游](https://zh.wikisource.org/zh-hans/%E8%A8%98%E6%89%BF%E5%A4%A9%E5%AF%BA%E5%A4%9C%E9%81%8A)|散文节选||
|2026-12-27|柳宗元|[江雪](https://zh.wikisource.org/zh-hans/%E6%B1%9F%E9%9B%AA)|古诗||
|2026-12-28|泰戈尔|[飞鸟集 · 一](https://www.gutenberg.org/files/6524/6524-h/6524-h.htm)|译诗节选|Stray Birds, I|
|2026-12-29|孟浩然|[春晓](https://zh.wikisource.org/zh-hans/%E6%98%A5%E6%9B%89_%28%E5%AD%9F%E6%B5%A9%E7%84%B6%29)|古诗||
|2026-12-30|周敦颐|[爱莲说](https://zh.wikisource.org/zh-hans/%E6%84%9B%E8%93%AE%E8%AA%AA)|散文节选||
|2026-12-31|王维|[鹿柴](https://zh.wikisource.org/zh-hans/%E9%B9%BF%E6%9F%B4_%28%E7%8E%8B%E7%B6%AD%29)|古诗||
|2027-01-01|李白|[早发白帝城](https://zh.wikisource.org/zh-hans/%E6%97%A9%E7%99%BC%E7%99%BD%E5%B8%9D%E5%9F%8E)|古诗||
|2027-01-02|布莱克|[天真的预兆](https://poets.org/anthology/blake-back/embed)|译诗节选|Auguries of Innocence|
|2027-01-03|张岱|[湖心亭看雪](https://zh.wikisource.org/zh-hans/%E6%B9%96%E5%BF%83%E4%BA%AD%E7%9C%8B%E9%9B%AA)|散文节选||
|2027-01-04|王维|[鸟鸣涧](https://zh.wikisource.org/zh-hans/%E9%B3%A5%E9%B3%B4%E6%BE%97)|古诗||
|2027-01-05|高鼎|[村居](https://zh.wikisource.org/zh-hans/%E6%9D%91%E5%B1%85_%28%E9%AB%98%E9%BC%8E%29)|古诗||
|2027-01-06|吴均|[与朱元思书](https://zh.wikisource.org/zh-hans/%E8%88%87%E6%9C%B1%E5%85%83%E6%80%9D%E6%9B%B8)|散文节选||
|2027-01-07|狄金森|[希望是羽翼之物](https://poets.org/poem/hope-thing-feathers-254)|译诗节选|“Hope” is the thing with feathers|
|2027-01-08|王之涣|[登鹳雀楼](https://zh.wikisource.org/zh-hans/%E7%99%BB%E9%B8%9B%E9%9B%80%E6%A8%93_%28%E7%8E%8B%E4%B9%8B%E6%B8%99%29)|古诗||
|2027-01-09|贾岛|[寻隐者不遇](https://zh.wikisource.org/zh-hans/%E5%B0%8B%E9%9A%B1%E8%80%85%E4%B8%8D%E9%81%87)|古诗||
|2027-01-10|刘禹锡|[陋室铭](https://zh.wikisource.org/zh-hans/%E9%99%8B%E5%AE%A4%E9%8A%98)|散文节选||
|2027-01-11|孟浩然|[宿建德江](https://zh.wikisource.org/zh-hans/%E5%AE%BF%E5%BB%BA%E5%BE%B7%E6%B1%9F)|古诗||
|2027-01-12|华兹华斯|[水仙](https://poets.org/poem/i-wandered-lonely-cloud/print)|译诗节选|I Wandered Lonely as a Cloud|
|2027-01-13|杜牧|[山行](https://zh.wikisource.org/zh-hans/%E5%B1%B1%E8%A1%8C_%28%E6%9D%9C%E7%89%A7%29)|古诗||
|2027-01-14|陶弘景|[答谢中书书](https://zh.wikisource.org/zh-hans/%E7%AD%94%E8%AC%9D%E4%B8%AD%E6%9B%B8%E6%9B%B8)|散文节选||
|2027-01-15|李白|[静夜思](https://zh.wikisource.org/zh-hans/%E9%9D%9C%E5%A4%9C%E6%80%9D)|古诗||
|2027-01-16|白居易|[池上二绝 · 其二](https://zh.wikisource.org/zh-hans/%E6%B1%A0%E4%B8%8A%E4%BA%8C%E7%B5%95)|古诗||
|2027-01-17|雪莱|[西风颂](https://poets.org/poem/ode-west-wind)|译诗节选|Ode to the West Wind|
|2027-01-18|陶渊明|[桃花源记](https://zh.wikisource.org/zh-hans/%E6%A1%83%E8%8A%B1%E6%BA%90%E8%A8%98)|散文节选||
|2027-01-19|张继|[枫桥夜泊](https://zh.wikisource.org/zh-hans/%E6%A5%93%E6%A9%8B%E5%A4%9C%E6%B3%8A)|古诗||
|2027-01-20|王维|[竹里馆](https://zh.wikisource.org/zh-hans/%E7%AB%B9%E9%87%8C%E9%A4%A8_%28%E7%8E%8B%E7%B6%AD%29)|古诗||
|2027-01-21|李白|[望庐山瀑布 · 其二](https://zh.wikisource.org/zh-hans/%E6%9C%9B%E5%BB%AC%E5%B1%B1%E7%80%91%E5%B8%83)|古诗||
|2027-01-22|苏轼|[题西林壁](https://zh.wikisource.org/zh-hans/%E9%A1%8C%E8%A5%BF%E6%9E%97%E5%A3%81)|古诗||
|2027-01-23|白居易|[赋得古原草送别](https://zh.wikisource.org/zh-hans/%E8%B3%A6%E5%BE%97%E5%8F%A4%E5%8E%9F%E8%8D%89%E9%80%81%E5%88%A5)|诗歌节选||
|2027-01-24|王羲之|[兰亭集序](https://zh.wikisource.org/zh-hans/%E8%98%AD%E4%BA%AD%E9%9B%86%E5%BA%8F)|散文节选||
|2027-01-25|李白|[古朗月行](https://zh.wikisource.org/zh-hans/%E5%8F%A4%E6%9C%97%E6%9C%88%E8%A1%8C)|诗歌节选||
