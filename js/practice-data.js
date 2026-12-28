/* 熊猫 基礎練習の中身。1つの練習 = 1件。
 *
 * 共通: id（変えない。学習記録のキーになる）, type, words（この練習で会える語。js/words.js の w と同じ表記）
 * 文は台本と同じ [中国語, ピンイン, 日本語]。中国語に半角英数字は入れない（音声を作れないため）。
 *
 * type
 *  guess  見当をつける   w, line, opts（先頭が正解。画面では混ぜる）, note
 *  next   続きはどっち   words[i] は ways[i] のつなぎ言葉。ways: [{ c: つなぎ言葉, head, end, ja, why }], extra: 余分な選択肢
 *  stance 本音はどっち   a / b: { line, means }  同じ2つの事実を逆の順番で言った2文
 *  grow   文を育てる     start: [語…], steps: [{ add, py, at: 入る位置の番号（先頭がお手本）, line, note }]
 *  trim   すっきり言う   parts: [断片…], drop: 省いてよい断片の番号（全部消して正解。一部だけなら「もう1つ消せます」）,
 *                       may: 消しても通じるが、ふつう残す断片（「それでも通じます」と返す）, long / short: 前と後の文（断片をつながず short を表示する）, note
 *  reply  あいづちを打つ p, r: [{ line, ok, back }]
 *  table  注文を聞く     orders: [{ who, voice, line, item }], items（注文されない品も混ざる）
 *  story  今夜のひと話   title, lines: [[…文, 話者]], stop: ここで一度止める行, ask, opts（先頭が正解）
 */
(function (root) {
  const P = [];
  const add = (type, list) => list.forEach((x) => P.push(Object.assign({ type }, x)));

  /* ---------- 見当をつける: 説明の前に、漢字と文脈から意味を推測する ---------- */
  add("guess", [
    { id: "g-nanguai", w: "难怪", py: "nánguài", words: ["难怪"], line: ["难怪他今天不喝酒，原来他要开车。", "Nánguài tā jīntiān bù hē jiǔ, yuánlái tā yào kāichē.", "どうりで今日は飲まないわけだ、車を運転するんだから。"], opts: ["どうりで", "あやしいことに", "困ったことに"], note: "理由がわかって納得した時の一言。「难怪！」だけでも、あいづちになります。" },
    { id: "g-renao", w: "热闹", py: "rènao", words: ["热闹"], line: ["周末晚上，这条街特别热闹。", "Zhōumò wǎnshang, zhè tiáo jiē tèbié rènao.", "週末の夜、この通りはとてもにぎやかです。"], opts: ["にぎやか", "蒸し暑い", "けんかが多い"], note: "いい意味の「にぎやか」。うるさくて困る時は「吵」を使います。" },
    { id: "g-duche", w: "堵车", py: "dǔchē", words: ["堵车"], line: ["路上堵车，我晚到十分钟。", "Lùshang dǔchē, wǒ wǎn dào shí fēnzhōng.", "道が渋滞しているので、10分遅れます。"], opts: ["渋滞する", "車が故障する", "駐車する"], note: "「堵」はふさがること。待ち合わせに遅れる時の定番の理由です。" },
    { id: "g-dabao", w: "打包", py: "dǎbāo", words: ["打包"], line: ["菜太多了，我们打包吧。", "Cài tài duō le, wǒmen dǎbāo ba.", "料理が多すぎるから、持ち帰りにしよう。"], opts: ["残りを持ち帰る", "割り勘にする", "もう一品頼む"], note: "「包」は包むこと。中国では残った料理を持ち帰るのはごく普通です。" },
    { id: "g-shunbian", w: "顺便", py: "shùnbiàn", words: ["顺便"], line: ["你下楼的时候，顺便帮我买瓶水。", "Nǐ xià lóu de shíhou, shùnbiàn bāng wǒ mǎi píng shuǐ.", "下に降りる時、ついでに水を1本買ってきて。"], opts: ["ついでに", "順番に", "便利に"], note: "「便」はここでは都合・機会のこと。頼みごとが軽くなる言い方です。" },
    { id: "g-suibian", w: "随便", py: "suíbiàn", words: ["随便"], line: ["喝什么都可以，随便点吧。", "Hē shénme dōu kěyǐ, suíbiàn diǎn ba.", "何を飲んでもいいから、好きに頼んで。"], opts: ["好きなように", "すぐに", "便利に"], note: "一言「随便」とだけ返すと「どうでもいい」と冷たく聞こえることもあります。" },
    { id: "g-xiaoxin", w: "小心", py: "xiǎoxīn", words: ["小心"], line: ["外面下雨了，路上小心。", "Wàimian xià yǔ le, lùshang xiǎoxīn.", "外は雨だから、帰り道気をつけて。"], opts: ["気をつける", "気が小さい", "細かい"], note: "日本語の「小心者」とは別の意味。別れぎわの「路上小心」は夜の会の定番です。" },
    { id: "g-fangxin", w: "放心", py: "fàngxīn", words: ["放心"], line: ["放心吧，我没喝多。", "Fàngxīn ba, wǒ méi hē duō.", "安心して、飲みすぎてないから。"], opts: ["安心する", "ぼんやりする", "心を打ち明ける"], note: "日本語の「放心状態」とは逆に、心配を手放してほっとすることです。" },
    { id: "g-mafan", w: "麻烦", py: "máfan", words: ["麻烦"], line: ["麻烦你帮我叫一辆车。", "Máfan nǐ bāng wǒ jiào yí liàng chē.", "お手数ですが、車を1台呼んでください。"], opts: ["お手数ですが", "急いで", "こっそり"], note: "頼む時に頭につけると丁寧になります。もとは「面倒だ」という意味です。" },
    { id: "g-lihai", w: "厉害", py: "lìhai", words: ["厉害"], line: ["你一个人吃了三十个饺子？真厉害！", "Nǐ yí ge rén chīle sānshí ge jiǎozi? Zhēn lìhai!", "一人で餃子を30個食べたの？すごいね！"], opts: ["すごい", "体に悪い", "危ない"], note: "「害」の字がありますが、ここではほめ言葉。「头疼得厉害」のように、程度がひどい時にも使います。" },
    { id: "g-xinwen", w: "新闻", py: "xīnwén", words: ["新闻"], line: ["我刚才在手机上看到一条新闻。", "Wǒ gāngcái zài shǒujī shang kàndào yì tiáo xīnwén.", "さっきスマホでニュースを見ました。"], opts: ["ニュース", "新聞紙", "うわさ話"], note: "紙の新聞は「报纸」です。" },
    { id: "g-mashang", w: "马上", py: "mǎshàng", words: ["马上"], line: ["我马上到，你们先点菜。", "Wǒ mǎshàng dào, nǐmen xiān diǎn cài.", "すぐ着くから、先に注文していて。"], opts: ["すぐに", "タクシーで", "遅れて"], note: "馬に乗ってすぐ、と覚えると忘れません。実際は少し待たされることもあります。" },
    { id: "g-dazhe", w: "打折", py: "dǎzhé", words: ["打折"], line: ["今天啤酒打折，买一瓶送一瓶。", "Jīntiān píjiǔ dǎzhé, mǎi yì píng sòng yì píng.", "今日はビールが割引で、1本買うと1本ついてきます。"], opts: ["割引する", "売り切れる", "値上がりする"], note: "「打八折」は8割の値段、つまり2割引。8割引ではありません。" },
    { id: "g-shengqi", w: "生气", py: "shēngqì", words: ["生气"], line: ["别生气，我不是故意的。", "Bié shēngqì, wǒ bú shì gùyì de.", "怒らないで、わざとじゃないんだ。"], opts: ["怒る", "元気を出す", "緊張する"], note: "日本語の「生気がある」とは別の意味です。" },
    { id: "g-tang", w: "汤", py: "tāng", words: ["汤"], line: ["这个汤很好喝，你尝尝。", "Zhège tāng hěn hǎohē, nǐ chángchang.", "このスープおいしいよ、飲んでみて。"], opts: ["スープ", "お湯", "お茶"], note: "お湯は「热水」。スープは「吃」ではなく「喝」を使います。" },
    { id: "g-zhaoji", w: "着急", py: "zháojí", words: ["着急"], line: ["别着急，慢慢说。", "Bié zháojí, mànmàn shuō.", "あせらないで、ゆっくり話して。"], opts: ["あせる", "急に着く", "忘れる"], note: "中国語がすぐ出てこない時、相手がかけてくれるやさしい一言です。" }
  ]);

  /* ---------- 続きはどっち: つなぎ言葉まで聞いて、続きを予想する ---------- */
  add("next", [
    { id: "n-gui", words: ["不过", "所以", "而且"], ways: [
      { c: "不过", head: ["这家店有点儿贵，不过", "Zhè jiā diàn yǒudiǎnr guì, búguò"], end: ["味道特别好。", "wèidào tèbié hǎo."], ja: "この店はちょっと高い。でも、味はすごくいい。", why: "「不过」のあとは向きが変わります。" },
      { c: "所以", head: ["这家店有点儿贵，所以", "Zhè jiā diàn yǒudiǎnr guì, suǒyǐ"], end: ["我们很少来。", "wǒmen hěn shǎo lái."], ja: "この店はちょっと高い。だから、あまり来ない。", why: "「所以」のあとは結果が来ます。" },
      { c: "而且", head: ["这家店有点儿贵，而且", "Zhè jiā diàn yǒudiǎnr guì, érqiě"], end: ["服务也不好。", "fúwù yě bù hǎo."], ja: "この店はちょっと高い。しかも、サービスもよくない。", why: "「而且」は同じ向きのことを重ねます。" }] },
    { id: "n-lei", words: ["所以", "不过", "因为"], ways: [
      { c: "所以", head: ["我今天很累，所以", "Wǒ jīntiān hěn lèi, suǒyǐ"], end: ["想早点儿回家。", "xiǎng zǎo diǎnr huí jiā."], ja: "今日は疲れた。だから早く帰りたい。", why: "疲れた結果、どうしたいか。" },
      { c: "不过", head: ["我今天很累，不过", "Wǒ jīntiān hěn lèi, búguò"], end: ["还能再喝一杯。", "hái néng zài hē yì bēi."], ja: "今日は疲れた。でも、もう1杯飲める。", why: "「不过」で予想と逆のほうへ。" },
      { c: "因为", head: ["我今天很累，因为", "Wǒ jīntiān hěn lèi, yīnwèi"], end: ["昨天只睡了三个小时。", "zuótiān zhǐ shuìle sān ge xiǎoshí."], ja: "今日は疲れた。昨日3時間しか寝ていないから。", why: "「因为」のあとは理由。あとから理由を足す言い方です。" }] },
    { id: "n-xiayu", words: ["如果", "因为", "不管…都…"], ways: [
      { c: "如果", head: ["如果明天下雨，", "Rúguǒ míngtiān xià yǔ,"], end: ["我们怎么办？", "wǒmen zěnme bàn?"], ja: "もし明日雨だったら、どうする？", why: "まだ決まっていないことなので、相談が続きます。" },
      { c: "因为…所以", head: ["因为明天下雨，所以", "Yīnwèi míngtiān xià yǔ, suǒyǐ"], end: ["比赛已经改到周日了。", "bǐsài yǐjīng gǎi dào zhōurì le."], ja: "明日は雨なので、試合はもう日曜に変わった。", why: "雨は確かなこととして話しているので、決まった結果が続きます。" },
      { c: "不管", head: ["不管明天下不下雨，", "Bùguǎn míngtiān xià bu xià yǔ,"], end: ["他都要去跑步。", "tā dōu yào qù pǎobù."], ja: "明日雨でも降らなくても、彼は走りに行く。", why: "「不管」と来たら「都」が続きます。" }] },
    { id: "n-zhongwen", words: ["而且", "不过", "所以"], ways: [
      { c: "而且", head: ["他会说中文，而且", "Tā huì shuō Zhōngwén, érqiě"], end: ["说得比我好。", "shuō de bǐ wǒ hǎo."], ja: "彼は中国語が話せる。しかも私より上手だ。", why: "いいことに、いいことを重ねます。" },
      { c: "不过", head: ["他会说中文，不过", "Tā huì shuō Zhōngwén, búguò"], end: ["说得有点儿慢。", "shuō de yǒudiǎnr màn."], ja: "彼は中国語が話せる。ただ、少しゆっくりだ。", why: "「不过」で少し割り引きます。" },
      { c: "所以", head: ["他会说中文，所以", "Tā huì shuō Zhōngwén, suǒyǐ"], end: ["点菜都让他来。", "diǎn cài dōu ràng tā lái."], ja: "彼は中国語が話せる。だから注文はいつも彼に任せる。", why: "「让他来」は「彼にやってもらう」。" }] },
    { id: "n-zaozou", words: ["结果", "因为"], extra: [["下次早点儿来吧。", "xià cì zǎo diǎnr lái ba."]], ways: [
      { c: "结果", head: ["昨天我想早点儿走，结果", "Zuótiān wǒ xiǎng zǎo diǎnr zǒu, jiéguǒ"], end: ["一直喝到十二点。", "yìzhí hē dào shí'èr diǎn."], ja: "昨日は早く帰りたかったのに、結局12時まで飲んでいた。", why: "「结果」は思わぬ結末の合図です。" },
      { c: "因为", head: ["昨天我想早点儿走，因为", "Zuótiān wǒ xiǎng zǎo diǎnr zǒu, yīnwèi"], end: ["今天一早要开会。", "jīntiān yìzǎo yào kāihuì."], ja: "昨日は早く帰りたかった。今日は朝から会議だから。", why: "早く帰りたかった理由です。" }] },
    { id: "n-chifan", words: ["然后", "一边…一边…", "除了…还…"], ways: [
      { c: "先…然后", head: ["我们先吃饭，然后", "Wǒmen xiān chī fàn, ránhòu"], end: ["去唱歌吧。", "qù chàng gē ba."], ja: "まずご飯を食べて、それから歌いに行こう。", why: "「先」が聞こえたら、次の予定が来ます。" },
      { c: "一边", head: ["我们一边吃饭，", "Wǒmen yìbiān chī fàn,"], end: ["一边看比赛吧。", "yìbiān kàn bǐsài ba."], ja: "ご飯を食べながら試合を見よう。", why: "「一边」は2つで1組。同時にすることが続きます。" },
      { c: "除了", head: ["除了吃饭，", "Chúle chī fàn,"], end: ["他还喜欢睡觉。", "tā hái xǐhuan shuìjiào."], ja: "彼は食べることのほかに、寝るのも好きだ。", why: "「除了」と来たら「还」や「也」が続きます。" }] },
    { id: "n-zouba", words: ["不然", "反正"], extra: [["菜真好吃。", "cài zhēn hǎochī."]], ways: [
      { c: "不然", head: ["我们走吧，不然", "Wǒmen zǒu ba, bùrán"], end: ["就没有地铁了。", "jiù méiyǒu dìtiě le."], ja: "もう行こう。でないと地下鉄がなくなる。", why: "「不然」のあとは、そうしないと困ること。" },
      { c: "反正", head: ["我们走吧，反正", "Wǒmen zǒu ba, fǎnzhèng"], end: ["菜也吃完了。", "cài yě chīwán le."], ja: "もう行こう。どうせ料理も食べ終わったし。", why: "「反正」は、そうしても問題ない理由を軽く足します。" }] },
    { id: "n-leishilei", words: ["是…，不过", "又…又…", "越…越…"], ways: [
      { c: "累是累", head: ["今天累是累，", "Jīntiān lèi shì lèi,"], end: ["不过很开心。", "búguò hěn kāixīn."], ja: "今日は疲れたことは疲れたけど、楽しかった。", why: "「A是A」は「たしかにAだけど」。必ず反対側が続きます。" },
      { c: "又累又", head: ["今天又累又", "Jīntiān yòu lèi yòu"], end: ["饿，先吃点儿东西吧。", "è, xiān chī diǎnr dōngxi ba."], ja: "今日は疲れたしおなかもすいた。まず何か食べよう。", why: "「又…又…」は似た状態を2つ並べます。" },
      { c: "越累", head: ["有时候人越累，", "Yǒu shíhou rén yuè lèi,"], end: ["越睡不着。", "yuè shuì bu zháo."], ja: "疲れているほど眠れないことがある。", why: "「越」が聞こえたら、もう1つの「越」を待ちます。" }] },
    { id: "n-xiaowang", words: ["是因为", "所以", "不过"], ways: [
      { c: "是因为", head: ["小王没来，是因为", "Xiǎo Wáng méi lái, shì yīnwèi"], end: ["他还在加班。", "tā hái zài jiābān."], ja: "王さんが来ていないのは、まだ残業しているからだ。", why: "来ない理由の説明です。" },
      { c: "所以", head: ["小王没来，所以", "Xiǎo Wáng méi lái, suǒyǐ"], end: ["我们只有三个人。", "wǒmen zhǐ yǒu sān ge rén."], ja: "王さんが来ていないので、3人しかいない。", why: "来ていない結果です。" },
      { c: "不过", head: ["小王没来，不过", "Xiǎo Wáng méi lái, búguò"], end: ["别的朋友都到了。", "biéde péngyou dōu dào le."], ja: "王さんは来ていないけど、ほかの友だちはみんな着いた。", why: "来ていない人から、来た人へ。「不过」で話の向きが変わります。" }] },
    { id: "n-la", words: ["但是", "所以", "而且"], ways: [
      { c: "但是", head: ["这个菜太辣了，但是", "Zhège cài tài là le, dànshì"], end: ["我还想吃一口。", "wǒ hái xiǎng chī yì kǒu."], ja: "この料理は辛すぎる。でも、もう一口食べたい。", why: "「但是」で気持ちが逆転します。" },
      { c: "所以", head: ["这个菜太辣了，所以", "Zhège cài tài là le, suǒyǐ"], end: ["我喝了三杯水。", "wǒ hēle sān bēi shuǐ."], ja: "この料理は辛すぎて、水を3杯飲んだ。", why: "辛かった結果です。" },
      { c: "而且", head: ["这个菜太辣了，而且", "Zhège cài tài là le, érqiě"], end: ["还特别咸。", "hái tèbié xián."], ja: "この料理は辛すぎるし、しかもすごくしょっぱい。", why: "不満に不満を重ねます。" }] }
  ]);

  /* ---------- 本音はどっち: 同じ事実でも、あとに言うほうに気持ちが乗る ---------- */
  add("stance", [
    { id: "s-gui", words: ["虽然…但是…"], ask: "この人は、この店に…", a: { line: ["虽然这家店很贵，但是很好吃。", "Suīrán zhè jiā diàn hěn guì, dànshì hěn hǎochī.", "この店は高いけど、おいしい。"], means: "また来たい" }, b: { line: ["虽然这家店很好吃，但是很贵。", "Suīrán zhè jiā diàn hěn hǎochī, dànshì hěn guì.", "この店はおいしいけど、高い。"], means: "あまり来たくない" } },
    { id: "s-shangban", words: ["虽然…但是…"], ask: "この人は、今夜の飲み会に…", a: { line: ["虽然明天要上班，但是我很想去。", "Suīrán míngtiān yào shàngbān, dànshì wǒ hěn xiǎng qù.", "明日は仕事だけど、とても行きたい。"], means: "来そう" }, b: { line: ["虽然我很想去，但是明天要上班。", "Suīrán wǒ hěn xiǎng qù, dànshì míngtiān yào shàngbān.", "とても行きたいけど、明日は仕事だ。"], means: "来なさそう" } },
    { id: "s-changge", words: ["虽然…但是…"], ask: "この人は、彼のことを…", a: { line: ["虽然他唱得不好，但是很喜欢唱歌。", "Suīrán tā chàng de bù hǎo, dànshì hěn xǐhuan chàng gē.", "彼は歌は下手だけど、歌うのが大好きだ。"], means: "ほほえましく見ている" }, b: { line: ["虽然他很喜欢唱歌，但是唱得不好。", "Suīrán tā hěn xǐhuan chàng gē, dànshì chàng de bù hǎo.", "彼は歌うのが大好きだけど、歌は下手だ。"], means: "正直、聞くのがつらい" } },
    { id: "s-gongzuo", words: ["虽然…但是…"], ask: "この人は、今の仕事が…", a: { line: ["虽然工作很忙，但是很有意思。", "Suīrán gōngzuò hěn máng, dànshì hěn yǒu yìsi.", "仕事は忙しいけど、おもしろい。"], means: "気に入っている" }, b: { line: ["虽然工作很有意思，但是很忙。", "Suīrán gōngzuò hěn yǒu yìsi, dànshì hěn máng.", "仕事はおもしろいけど、忙しい。"], means: "少しつらい" } },
    { id: "s-fangzi", words: ["虽然…但是…"], ask: "この人は、この部屋を…", a: { line: ["虽然房间很小，但是离公司很近。", "Suīrán fángjiān hěn xiǎo, dànshì lí gōngsī hěn jìn.", "部屋は狭いけど、会社に近い。"], means: "借りそう" }, b: { line: ["虽然离公司很近，但是房间很小。", "Suīrán lí gōngsī hěn jìn, dànshì fángjiān hěn xiǎo.", "会社に近いけど、部屋は狭い。"], means: "借りなさそう" } },
    { id: "s-heduo", words: ["虽然…但是…"], ask: "この人は、昨日の夜を…", a: { line: ["虽然昨天喝多了，但是很开心。", "Suīrán zuótiān hē duō le, dànshì hěn kāixīn.", "昨日は飲みすぎたけど、楽しかった。"], means: "いい夜だったと思っている" }, b: { line: ["虽然昨天很开心，但是喝多了。", "Suīrán zuótiān hěn kāixīn, dànshì hē duō le.", "昨日は楽しかったけど、飲みすぎた。"], means: "少し反省している" } },
    { id: "s-man", words: ["虽然…但是…"], ask: "この人は、先生の話し方に…", a: { line: ["虽然老师说得很慢，但是很清楚。", "Suīrán lǎoshī shuō de hěn màn, dànshì hěn qīngchu.", "先生は話すのがゆっくりだけど、はっきりしている。"], means: "満足している" }, b: { line: ["虽然老师说得很清楚，但是很慢。", "Suīrán lǎoshī shuō de hěn qīngchu, dànshì hěn màn.", "先生の話ははっきりしているけど、ゆっくりだ。"], means: "少しじれったい" } }
  ]);

  /* ---------- 文を育てる: 短い文に、1つずつ語を差し込む ---------- */
  add("grow", [
    { id: "w-tongshi", words: ["跟"], start: [["我", "wǒ"], ["去", "qù"], ["吃饭", "chī fàn"]], ja: "私はご飯に行く。", steps: [
      { add: "跟同事", py: "gēn tóngshì", at: [1, 2], line: ["我跟同事去吃饭。", "Wǒ gēn tóngshì qù chī fàn.", "同僚とご飯に行く。"], note: "「誰と」は「吃饭」より前。「我去跟同事吃饭」とも言えます。" },
      { add: "下班以后", py: "xiàbān yǐhòu", at: [1, 0, 2], line: ["我下班以后跟同事去吃饭。", "Wǒ xiàbān yǐhòu gēn tóngshì qù chī fàn.", "仕事のあと、同僚とご飯に行く。"], note: "「いつ」も動詞の前。文の頭に置いても大丈夫です。" },
      { add: "附近", py: "fùjìn", at: [4], line: ["我下班以后跟同事去附近吃饭。", "Wǒ xiàbān yǐhòu gēn tóngshì qù fùjìn chī fàn.", "仕事のあと、同僚と近くへご飯に行く。"], note: "「去」のすぐあとに行き先。" }] },
    { id: "w-yidianr", words: ["会", "只"], start: [["他", "tā"], ["说", "shuō"], ["中文", "Zhōngwén"]], ja: "彼は中国語を話す。", steps: [
      { add: "会", py: "huì", at: [1], line: ["他会说中文。", "Tā huì shuō Zhōngwén.", "彼は中国語が話せる。"], note: "「できる」は動詞の前。" },
      { add: "一点儿", py: "yìdiǎnr", at: [3], line: ["他会说一点儿中文。", "Tā huì shuō yìdiǎnr Zhōngwén.", "彼は中国語が少し話せる。"], note: "量は、動詞と物のあいだ。日本語の語順につられやすい所です。" },
      { add: "只", py: "zhǐ", at: [1], line: ["他只会说一点儿中文。", "Tā zhǐ huì shuō yìdiǎnr Zhōngwén.", "彼は中国語が少ししか話せない。"], note: "「だけ」は「できる」よりも前。" }] },
    { id: "w-liangping", words: ["瓶"], start: [["我", "wǒ"], ["喝了", "hēle"], ["啤酒", "píjiǔ"]], ja: "私はビールを飲んだ。", steps: [
      { add: "两瓶", py: "liǎng píng", at: [2], line: ["我喝了两瓶啤酒。", "Wǒ hēle liǎng píng píjiǔ.", "ビールを2本飲んだ。"], note: "数は、物のすぐ前。" },
      { add: "昨天", py: "zuótiān", at: [0, 1], line: ["昨天我喝了两瓶啤酒。", "Zuótiān wǒ hēle liǎng píng píjiǔ.", "昨日ビールを2本飲んだ。"], note: "「我昨天…」でも「昨天我…」でも大丈夫。" },
      { add: "和小王", py: "hé Xiǎo Wáng", at: [2], line: ["昨天我和小王喝了两瓶啤酒。", "Zuótiān wǒ hé Xiǎo Wáng hēle liǎng píng píjiǔ.", "昨日、王さんとビールを2本飲んだ。"], note: "「誰と」は動詞の前。" }] },
    { id: "w-bi", words: ["比…多多了"], start: [["这个菜", "zhège cài"], ["好吃", "hǎochī"]], ja: "この料理は（ほかのより）おいしい。", steps: [
      { add: "比那个", py: "bǐ nàge", at: [1], line: ["这个菜比那个好吃。", "Zhège cài bǐ nàge hǎochī.", "この料理はあれよりおいしい。"], note: "「〜より」は形容詞の前。" },
      { add: "多了", py: "duō le", at: [3], line: ["这个菜比那个好吃多了。", "Zhège cài bǐ nàge hǎochī duō le.", "この料理はあれよりずっとおいしい。"], note: "差の大きさは、いちばん後ろ。「很」は使えません。" },
      { add: "我觉得", py: "wǒ juéde", at: [0, 1], line: ["我觉得这个菜比那个好吃多了。", "Wǒ juéde zhège cài bǐ nàge hǎochī duō le.", "この料理はあれよりずっとおいしいと思う。"], note: "「〜と思う」は文の頭につけるだけ。「这个菜我觉得…」とも言えます。" }] },
    { id: "w-yibian", words: ["能不能", "遍"], start: [["你", "nǐ"], ["说", "shuō"]], ja: "あなたが話す。", steps: [
      { add: "一遍", py: "yí biàn", at: [2], line: ["你说一遍。", "Nǐ shuō yí biàn.", "一度言ってみて。"], note: "回数は動詞の後ろ。" },
      { add: "再", py: "zài", at: [1], line: ["你再说一遍。", "Nǐ zài shuō yí biàn.", "もう一度言って。"], note: "「もう一度」の「再」は動詞の前。回数と前後に分かれます。" },
      { add: "能不能", py: "néng bu néng", at: [1], line: ["你能不能再说一遍？", "Nǐ néng bu néng zài shuō yí biàn?", "もう一度言ってもらえますか？"], note: "命令がお願いになりました。聞き取れなかった時に、そのまま使えます。" }] },
    { id: "w-ba", words: ["把"], start: [["你", "nǐ"], ["拿过来", "ná guòlai"]], ja: "あなたが持ってくる。", steps: [
      { add: "把那瓶酒", py: "bǎ nà píng jiǔ", at: [1], line: ["你把那瓶酒拿过来。", "Nǐ bǎ nà píng jiǔ ná guòlai.", "あのお酒を持ってきて。"], note: "「把」で、動かす物を動詞の前に出します。" },
      { add: "帮我", py: "bāng wǒ", at: [1, 2], line: ["你帮我把那瓶酒拿过来。", "Nǐ bāng wǒ bǎ nà píng jiǔ ná guòlai.", "あのお酒、持ってきてくれる？"], note: "「帮我」を足すと、命令がお願いになります。" },
      { add: "请", py: "qǐng", at: [0], line: ["请你帮我把那瓶酒拿过来。", "Qǐng nǐ bāng wǒ bǎ nà píng jiǔ ná guòlai.", "あのお酒を持ってきてください。"], note: "「请」は文の頭。店の人にも使えます。" }] },
    { id: "w-sannian", words: ["差不多"], start: [["我们", "wǒmen"], ["认识", "rènshi"]], ja: "私たちは知り合いだ。", steps: [
      { add: "三年了", py: "sān nián le", at: [2], line: ["我们认识三年了。", "Wǒmen rènshi sān nián le.", "知り合って3年になる。"], note: "長さは動詞の後ろ。最後の「了」で「今もうそうなっている」。" },
      { add: "已经", py: "yǐjīng", at: [1, 2], line: ["我们已经认识三年了。", "Wǒmen yǐjīng rènshi sān nián le.", "もう知り合って3年になる。"], note: "「已经」は「了」と組みになります。" },
      { add: "差不多", py: "chàbuduō", at: [3, 2, 1], line: ["我们已经认识差不多三年了。", "Wǒmen yǐjīng rènshi chàbuduō sān nián le.", "もう知り合って3年近くになる。"], note: "「だいたい」は、数のすぐ前に置くとはっきり伝わります。" }] }
  ]);

  /* ---------- すっきり言う: 会話で省いてもよい語を消す（長い文も正しい） ---------- */
  add("trim", [
    { id: "c-kaihui", words: ["因为", "所以"], parts: ["因为", "明天要开会，", "所以", "今天不能喝太多。"], drop: [0, 2], long: ["因为明天要开会，所以今天不能喝太多。", "Yīnwèi míngtiān yào kāihuì, suǒyǐ jīntiān bù néng hē tài duō.", "明日は会議なので、今日はあまり飲めない。"], short: ["明天要开会，今天不能喝太多。", "Míngtiān yào kāihuì, jīntiān bù néng hē tài duō.", "明日会議だから、今日はあまり飲めない。"], note: "理由→結果の順に並べるだけで、会話では十分伝わります。" },
    { id: "c-duche", words: ["因为", "所以"], parts: ["因为", "路上堵车，", "所以", "我晚到一会儿。"], drop: [0, 2], long: ["因为路上堵车，所以我晚到一会儿。", "Yīnwèi lùshang dǔchē, suǒyǐ wǒ wǎn dào yíhuìr.", "渋滞しているので、少し遅れます。"], short: ["路上堵车，我晚到一会儿。", "Lùshang dǔchē, wǒ wǎn dào yíhuìr.", "渋滞で、少し遅れるね。"], note: "急いで送るメッセージなら、短いほうが自然です。" },
    { id: "c-ting", words: ["虽然…但是…"], parts: ["虽然", "我不会唱，", "但是", "我喜欢听。"], drop: [0], long: ["虽然我不会唱，但是我喜欢听。", "Suīrán wǒ bú huì chàng, dànshì wǒ xǐhuan tīng.", "私は歌えないけど、聴くのは好きです。"], short: ["我不会唱，但是我喜欢听。", "Wǒ bú huì chàng, dànshì wǒ xǐhuan tīng.", "歌えないけど、聴くのは好き。"], note: "省けるのは「虽然」。「但是」は話の向きが変わる合図なので残します。" },
    { id: "c-duochi", words: ["如果"], parts: ["如果", "喜欢，", "就", "多吃点儿。"], drop: [0], may: [2], long: ["如果喜欢，就多吃点儿。", "Rúguǒ xǐhuan, jiù duō chī diǎnr.", "もし好きなら、たくさん食べて。"], short: ["喜欢就多吃点儿。", "Xǐhuan jiù duō chī diǎnr.", "好きならたくさん食べて。"], note: "「就」が残っていれば、「〜なら」は伝わります。" },
    { id: "c-huanyijia", words: ["如果"], parts: ["如果", "不好吃，", "就", "换一家吧。"], drop: [0], may: [2], long: ["如果不好吃，就换一家吧。", "Rúguǒ bù hǎochī, jiù huàn yì jiā ba.", "もしおいしくなかったら、店を変えよう。"], short: ["不好吃就换一家吧。", "Bù hǎochī jiù huàn yì jiā ba.", "おいしくなかったら店を変えよう。"], note: "短い条件は、一息で言ってしまいます。「もし」と「就」の両方を消すと「おいしくないから変えよう」とも聞こえるので、「就」は残します。" }
  ]);

  /* ---------- あいづちを打つ: 返し方で、相手の反応が変わる ---------- */
  add("reply", [
    { id: "r-shiping", words: ["真的假的", "厉害"], p: ["我昨天喝了十瓶啤酒。", "Wǒ zuótiān hēle shí píng píjiǔ.", "昨日ビールを10本飲んだんだ。"], r: [
      { line: ["真的假的？", "Zhēn de jiǎ de?", "ほんとに？"], ok: true, back: ["真的！今天头还疼呢。", "Zhēn de! Jīntiān tóu hái téng ne.", "ほんとだよ！今日まだ頭が痛い。"] },
      { line: ["厉害！", "Lìhai!", "すごい！"], ok: true, back: ["哪里哪里，我妻子很生气。", "Nǎlǐ nǎlǐ, wǒ qīzi hěn shēngqì.", "いやいや、妻が怒ってるよ。"] },
      { line: ["恭喜恭喜！", "Gōngxǐ gōngxǐ!", "おめでとう！"], ok: false, back: ["啊？恭喜什么？", "Á? Gōngxǐ shénme?", "え？何がおめでとう？"] }] },
    { id: "r-jiehun", words: ["恭喜", "真的假的"], p: ["我下个月要结婚了。", "Wǒ xià ge yuè yào jiéhūn le.", "来月結婚するんだ。"], r: [
      { line: ["恭喜恭喜！", "Gōngxǐ gōngxǐ!", "おめでとう！"], ok: true, back: ["谢谢！你一定要来啊！", "Xièxie! Nǐ yídìng yào lái a!", "ありがとう！絶対来てよ！"] },
      { line: ["真的假的？", "Zhēn de jiǎ de?", "ほんとに？"], ok: true, back: ["真的！你看，这是我们的照片。", "Zhēn de! Nǐ kàn, zhè shì wǒmen de zhàopiàn.", "ほんと！見て、これ二人の写真。"] },
      { line: ["没事没事。", "Méi shì méi shì.", "大丈夫、大丈夫。"], ok: false, back: ["啊？我没说对不起啊。", "Á? Wǒ méi shuō duìbuqǐ a.", "え？謝ってないけど。"] }] },
    { id: "r-zhongwen", words: ["哪里哪里"], p: ["你的中文说得真好！", "Nǐ de Zhōngwén shuō de zhēn hǎo!", "中国語が本当に上手ですね！"], r: [
      { line: ["哪里哪里。", "Nǎlǐ nǎlǐ.", "いえいえ。"], ok: true, back: ["你太客气了。", "Nǐ tài kèqi le.", "ご謙遜を。"] },
      { line: ["谢谢，我还在学。", "Xièxie, wǒ hái zài xué.", "ありがとう、まだ勉強中です。"], ok: true, back: ["那我们以后多聊聊！", "Nà wǒmen yǐhòu duō liáoliao!", "じゃあこれからもっと話そう！"] },
      { line: ["怎么了？", "Zěnme le?", "どうしたの？"], ok: false, back: ["没什么，我在说你的中文好。", "Méi shénme, wǒ zài shuō nǐ de Zhōngwén hǎo.", "いや、中国語が上手だねって話。"] }] },
    { id: "r-duche", words: ["没事", "堵车"], p: ["不好意思，路上堵车，我来晚了。", "Bù hǎoyìsi, lùshang dǔchē, wǒ lái wǎn le.", "ごめん、渋滞で遅くなった。"], r: [
      { line: ["没事，我也刚到。", "Méi shì, wǒ yě gāng dào.", "大丈夫、私も今着いたところ。"], ok: true, back: ["那就好，点菜了吗？", "Nà jiù hǎo, diǎn cài le ma?", "よかった、もう注文した？"] },
      { line: ["没关系，先喝杯茶吧。", "Méi guānxi, xiān hē bēi chá ba.", "いいよ、まずお茶でも。"], ok: true, back: ["谢谢，渴死我了。", "Xièxie, kě sǐ wǒ le.", "ありがとう、のどがからからだよ。"] },
      { line: ["好主意！", "Hǎo zhǔyi!", "いい考え！"], ok: false, back: ["啊？堵车是好主意？", "Á? Dǔchē shì hǎo zhǔyi?", "え？渋滞がいい考え？"] }] },
    { id: "r-changge", words: ["好主意"], p: ["下次我们一起去唱歌吧。", "Xià cì wǒmen yìqǐ qù chàng gē ba.", "今度いっしょに歌いに行こう。"], r: [
      { line: ["好主意！", "Hǎo zhǔyi!", "いいね！"], ok: true, back: ["那就这么说定了！", "Nà jiù zhème shuōdìng le!", "じゃあ決まり！"] },
      { line: ["好啊，不过我唱得不好。", "Hǎo a, búguò wǒ chàng de bù hǎo.", "いいよ、でも歌は下手だよ。"], ok: true, back: ["没事，我也不会唱。", "Méi shì, wǒ yě bú huì chàng.", "大丈夫、私も歌えないから。"] },
      { line: ["辛苦了。", "Xīnkǔ le.", "お疲れさま。"], ok: false, back: ["还没唱呢，辛苦什么？", "Hái méi chàng ne, xīnkǔ shénme?", "まだ歌ってないのに、何がお疲れ？"] }] },
    { id: "r-jiaban", words: ["辛苦"], p: ["我最近特别忙，每天都加班。", "Wǒ zuìjìn tèbié máng, měi tiān dōu jiābān.", "最近すごく忙しくて、毎日残業なんだ。"], r: [
      { line: ["辛苦了。", "Xīnkǔ le.", "お疲れさま。"], ok: true, back: ["谢谢，今天终于能放松一下了。", "Xièxie, jīntiān zhōngyú néng fàngsōng yíxià le.", "ありがとう、今日はやっとくつろげるよ。"] },
      { line: ["那今天多吃点儿。", "Nà jīntiān duō chī diǎnr.", "じゃあ今日はたくさん食べて。"], ok: true, back: ["对，今天我要吃三碗饭！", "Duì, jīntiān wǒ yào chī sān wǎn fàn!", "うん、今日はご飯3杯食べるぞ！"] },
      { line: ["太好了！", "Tài hǎo le!", "よかったね！"], ok: false, back: ["好什么啊，我都快累死了。", "Hǎo shénme a, wǒ dōu kuài lèi sǐ le.", "よくないよ、もうくたくただよ。"] }] },
    { id: "r-ribenren", words: ["猜"], p: ["我猜你是日本人。", "Wǒ cāi nǐ shì Rìběnrén.", "あなた、日本人でしょう。"], r: [
      { line: ["你怎么知道的？", "Nǐ zěnme zhīdào de?", "どうしてわかったの？"], ok: true, back: ["你每次都说“不好意思”。", "Nǐ měi cì dōu shuō “bù hǎoyìsi”.", "いつも「すみません」って言うから。"] },
      { line: ["你猜对了！", "Nǐ cāi duì le!", "当たり！"], ok: true, back: ["我就知道！来，喝一杯！", "Wǒ jiù zhīdào! Lái, hē yì bēi!", "やっぱり！さあ、1杯飲もう！"] },
      { line: ["慢走。", "Màn zǒu.", "お気をつけて。"], ok: false, back: ["啊？我还不想走呢！", "Á? Wǒ hái bù xiǎng zǒu ne!", "え？まだ帰る気はないよ！"] }] },
    { id: "r-bula", words: ["尝尝"], p: ["这个菜不辣，你尝尝。", "Zhège cài bú là, nǐ chángchang.", "この料理は辛くないよ、食べてみて。"], r: [
      { line: ["真的不辣吗？", "Zhēn de bú là ma?", "本当に辛くない？"], ok: true, back: ["真的，就一点点。", "Zhēn de, jiù yìdiǎndiǎn.", "本当、ほんの少しだけ。"] },
      { line: ["好，我吃一口。", "Hǎo, wǒ chī yì kǒu.", "うん、一口食べてみる。"], ok: true, back: ["怎么样？好吃吧？", "Zěnmeyàng? Hǎochī ba?", "どう？おいしいでしょ？"] },
      { line: ["好久不见。", "Hǎo jiǔ bú jiàn.", "久しぶり。"], ok: false, back: ["啊？我们不是一直在一起吗？", "Á? Wǒmen bú shì yìzhí zài yìqǐ ma?", "え？ずっと一緒にいたよね？"] }] }
  ]);

  /* ---------- 注文を聞く: 3人の話を聞いて、誰に何を出すか決める ---------- */
  add("table", [
    { id: "t-drink", title: "最初の飲み物", words: ["先来", "冰的"], items: ["热茶|熱いお茶", "冰啤酒|冷えたビール", "可乐|コーラ", "白酒|白酒", "冰水|氷水"], orders: [
      { who: "王姐", voice: "me", line: ["我不喝酒，要一杯热茶。", "Wǒ bù hē jiǔ, yào yì bēi rè chá.", "お酒は飲まないので、熱いお茶を。"], item: 0 },
      { who: "老王", voice: "p", line: ["先来一瓶啤酒，要冰的。", "Xiān lái yì píng píjiǔ, yào bīng de.", "まずビール1本、冷えたので。"], item: 1 },
      { who: "小李", voice: "man", line: ["我是开车来的，喝可乐吧。", "Wǒ shì kāichē lái de, hē kělè ba.", "車で来たから、コーラにするよ。"], item: 2 }] },
    { id: "t-noodle", title: "しめの注文", words: ["就行"], items: ["鸡蛋面|卵の麺", "汤|スープ", "牛肉面（辣）|牛肉麺（辛い）", "牛肉面（不辣）|牛肉麺（辛くない）", "米饭|ご飯"], orders: [
      { who: "老王", voice: "p", line: ["我怕辣，来一碗鸡蛋面。", "Wǒ pà là, lái yì wǎn jīdànmiàn.", "辛いのは苦手だから、卵の麺を。"], item: 0 },
      { who: "王姐", voice: "me", line: ["我不太饿，来个汤就行。", "Wǒ bú tài è, lái ge tāng jiù xíng.", "あまりおなかがすいてないから、スープだけでいい。"], item: 1 },
      { who: "小李", voice: "man", line: ["我要牛肉面，越辣越好。", "Wǒ yào niúròumiàn, yuè là yuè hǎo.", "牛肉麺で、辛いほどいい。"], item: 2 }] },
    { id: "t-change", title: "気が変わる人たち", words: ["算了", "不过", "可是"], items: ["果汁|ジュース", "果汁（不冰）|ジュース（冷やさない）", "茶|お茶", "红酒|赤ワイン", "白酒|白酒"], orders: [
      { who: "王姐", voice: "me", line: ["我要红酒……算了，还是喝果汁吧。", "Wǒ yào hóngjiǔ… suànle, háishi hē guǒzhī ba.", "赤ワインを…やっぱりやめて、ジュースにする。"], item: 0 },
      { who: "小李", voice: "man", line: ["我也要果汁，不过不要冰的。", "Wǒ yě yào guǒzhī, búguò bú yào bīng de.", "僕もジュース、でも冷やさないで。"], item: 1 },
      { who: "老王", voice: "p", line: ["我想喝白酒，可是医生不让我喝，来杯茶吧。", "Wǒ xiǎng hē báijiǔ, kěshì yīshēng bú ràng wǒ hē, lái bēi chá ba.", "白酒が飲みたいけど医者に止められてるから、お茶で。"], item: 2 }] }
  ]);

  /* ---------- 今夜のひと話: 1回の終わりに聞く、オチのある短い話 ---------- */
  add("story", [
    { id: "h-duche", title: "渋滞のタクシー", words: ["堵车", "着急", "如果"], stop: 4, ask: "運転手さんは何と言った？", opts: ["一人で渋滞は退屈だから、行かないで", "お金を先に払って", "歩くなら一緒に行く"], lines: [
      ["我上了一辆出租车，师傅说十分钟就到。", "Wǒ shàngle yí liàng chūzūchē, shīfu shuō shí fēnzhōng jiù dào.", "タクシーに乗ったら、運転手さんは10分で着くと言った。", "p"],
      ["可是路上堵车，我们堵了半个小时。", "Kěshì lùshang dǔchē, wǒmen dǔle bàn ge xiǎoshí.", "ところが渋滞で、30分動けなかった。", "p"],
      ["我很着急，师傅说：“如果走路，五分钟就到了。”", "Wǒ hěn zháojí, shīfu shuō: “Rúguǒ zǒu lù, wǔ fēnzhōng jiù dào le.”", "あせっていると、運転手さんが「歩けば5分で着くよ」と言う。", "p"],
      ["我说：“那我下车吧。”", "Wǒ shuō: “Nà wǒ xià chē ba.”", "「じゃあ降ります」と私は言った。", "p"],
      ["师傅说：“别走啊，我一个人堵车，多没意思！”", "Shīfu shuō: “Bié zǒu a, wǒ yí ge rén dǔchē, duō méi yìsi!”", "運転手さんは言った。「行かないでよ、一人で渋滞なんて退屈じゃないか！」", "p"]] },
    { id: "h-suibian", title: "何でもいい", words: ["随便", "那就"], stop: 4, ask: "友だちは何と言った？", opts: ["言ったでしょ、何でもいいって", "家で食べたい", "火鍋がいい"], lines: [
      ["下班以后，我问朋友想吃什么。", "Xiàbān yǐhòu, wǒ wèn péngyou xiǎng chī shénme.", "仕事のあと、友だちに何が食べたいか聞いた。", "p"],
      ["她说：“随便。”", "Tā shuō: “Suíbiàn.”", "友だちは「何でもいい」と言った。", "p"],
      ["我说吃火锅，她说太热。我说吃日本菜，她说太贵。", "Wǒ shuō chī huǒguō, tā shuō tài rè. Wǒ shuō chī Rìběn cài, tā shuō tài guì.", "火鍋と言えば「暑い」。日本料理と言えば「高い」。", "p"],
      ["我问：“那你想吃什么？”", "Wǒ wèn: “Nà nǐ xiǎng chī shénme?”", "「じゃあ何が食べたいの？」と私は聞いた。", "p"],
      ["她说：“我不是说了吗？随便！”", "Tā shuō: “Wǒ bú shì shuō le ma? Suíbiàn!”", "友だちは言った。「言ったでしょ？何でもいいって！」", "p"]] },
    { id: "h-maijiu", title: "飲めない小李", words: ["难怪", "一点儿都不", "可是"], stop: 4, ask: "小李が平気だった理由は？", opts: ["家が酒屋だから", "水を飲んでいたから", "もう酔っていたから"], lines: [
      ["小李说他不会喝酒。", "Xiǎo Lǐ shuō tā bú huì hē jiǔ.", "李くんは、お酒は飲めないと言った。", "p"],
      ["大家说：“没关系，喝一点儿吧。”", "Dàjiā shuō: “Méi guānxi, hē yìdiǎnr ba.”", "みんなは「大丈夫、少しだけ」と勧めた。", "p"],
      ["他喝了五杯，脸一点儿都不红。", "Tā hēle wǔ bēi, liǎn yìdiǎnr dōu bù hóng.", "彼は5杯飲んだが、顔が少しも赤くならない。", "p"],
      ["老王问：“你不是不会喝酒吗？”", "Lǎo Wáng wèn: “Nǐ bú shì bú huì hē jiǔ ma?”", "王さんが「飲めないんじゃなかったの？」と聞いた。", "p"],
      ["小李说：“我不会喝，可是我会卖。我家是卖酒的。”", "Xiǎo Lǐ shuō: “Wǒ bú huì hē, kěshì wǒ huì mài. Wǒ jiā shì mài jiǔ de.”", "李くんは言った。「飲むのはだめですが、売るのは得意です。うちは酒屋なので」", "p"],
      ["大家说：“难怪！”", "Dàjiā shuō: “Nánguài!”", "みんなは言った。「どうりで！」", "p"]] },
    { id: "h-diancai", title: "中国語が上手な日本人", words: ["哪里哪里", "如果", "又"], stop: 4, ask: "友だちが本当に言いたかったのは？", opts: ["上手なせいで、お金がかかった", "発音を直したほうがいい", "もっと料理を頼んでほしい"], lines: [
      ["我在饭馆儿用中文点菜。", "Wǒ zài fànguǎnr yòng Zhōngwén diǎn cài.", "レストランで、中国語で注文した。", "p"],
      ["服务员说：“您的中文真好！”", "Fúwùyuán shuō: “Nín de Zhōngwén zhēn hǎo!”", "店員さんが「中国語がお上手ですね！」と言った。", "p"],
      ["我很高兴，又点了三个菜。", "Wǒ hěn gāoxìng, yòu diǎnle sān ge cài.", "うれしくなって、料理をもう3品頼んだ。", "p"],
      ["朋友也说：“你的中文真好。”我说：“哪里哪里。”", "Péngyou yě shuō: “Nǐ de Zhōngwén zhēn hǎo.” Wǒ shuō: “Nǎlǐ nǎlǐ.”", "友だちも「中国語うまいね」と言うので、「いやいや」と返した。", "p"],
      ["朋友说：“如果不好，我们就不用花这么多钱了。”", "Péngyou shuō: “Rúguǒ bù hǎo, wǒmen jiù búyòng huā zhème duō qián le.”", "友だちは言った。「下手だったら、こんなにお金を使わずにすんだのに」", "p"]] }
  ]);

  /* js/words.js にまだない語（形は WORDS と同じ。例文は上の練習の文） */
  const NEW_WORDS = [
    { w: "虽然…但是…", py: "suīrán…dànshì…", ja: "〜だけど…。言いたいことは「但是」のあとに来る。", kind: "接続詞", hsk: 2 },
    { w: "顺便", py: "shùnbiàn", ja: "ついでに。", kind: "単語", hsk: 4 },
    { w: "打折", py: "dǎzhé", ja: "割引する。「打八折」＝2割引。", kind: "単語", hsk: 4 },
    { w: "生气", py: "shēngqì", ja: "怒る。", kind: "単語", hsk: 3 },
    { w: "新闻", py: "xīnwén", ja: "ニュース。", kind: "単語", hsk: 3 },
    { w: "汤", py: "tāng", ja: "スープ。", kind: "単語", hsk: 3 },
    { w: "跟", py: "gēn", ja: "〜と（一緒に）。", kind: "単語", hsk: 2 },
    { w: "把", py: "bǎ", ja: "〜を（どうする）。動かす物を動詞の前に出す。", kind: "単語", hsk: 3 }
  ];
  P.forEach((x) => x.words.forEach((w) => { const n = NEW_WORDS.find((v) => v.w === w); if (n) (n.ex = n.ex || []).push(x.id); }));

  const api = { PRACTICE: P, NEW_WORDS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else Object.assign(root, { PRACTICE: P, PRACTICE_WORDS: NEW_WORDS });
})(typeof window !== "undefined" ? window : globalThis);
