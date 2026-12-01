const artwork = {
  basket: ["basket.png", "🧺", "./vegetable-crate.png"],
  stone: ["stone.png", "🪨"],
  greens: ["greens.png", "🥬"],
  rice: ["puffed-rice.png", "🍘"],
  cat: ["sleepy-cat.png", "🐈"],
  catSniff: ["dogsmellcat.png", "🐈", "./assets/images/sleepy-cat.png"],
  catAwake: ["calico.jpg", "🐈", "./assets/images/sleepy-cat.png"],
  rival: ["rival-grandpa.png", "🧓"],
  fight: ["crayon-fight.png", "💥"],
  scooter: ["scooter.png", "🛵", "./scooter.png"],
  ambulance: ["ambulance-red-light.png", "🚑"],
  dog: ["ougao-walk.png", "🐕‍🦺"],
};

const eventScenes = {
  cat: {
    title: "睡咪",
    text: "睡咪翻著肚子，睡得正熟。",
    kind: "cat",
  },
  catTimer: {
    title: "睡咪抖了一下耳朵",
    text: "警戒條滿之前，快選「收手」或「偷舔」。條一滿，睡咪就會醒！",
    kind: "catSniff",
    meter: true,
  },
  rival: {
    title: "阿嬤的仇人",
    text: "「啊妳還記得二十年前那句話喔？」",
    kind: "rival",
  },
};

const eventChoices = {
  pass: "路過",
  sniff: "聞一下",
  retreat: "收手",
  lick: "偷舔",
  defuse: "記得啊。欸，你今天是來買什麼的？",
  provoke: "記得啊。你那時候講得比現在還大聲。",
};

const outcomes = {
  pass: { points: 10, title: "睡咪沒醒", text: "從睡咪旁邊安靜走過。" },
  retreat: { points: 40, title: "歐告收手了", text: "聞一下就走。" },
  lick: { points: 100, title: "歐告得逞了", text: "偷舔成功。" },
  catLoss: {
    title: "！睡咪醒了",
    text: "睡咪睜開眼看著你。市場散步到此為止。",
    kind: "catAwake",
    cause: "cat",
    description: "警戒條滿了，睡咪被吵醒了。",
  },
  defuse: { points: 50, title: "歐告圓場成功", text: "成功把話題轉回買菜。" },
  provoke: {
    title: "市場大亂鬥",
    text: "一陣煙、幾顆星星。阿嬤走回來了。",
    kind: "fight",
  },
  scooterDodge: { points: 10, text: "閃過機車。" },
  scooterLoss: {
    title: "救護車來了",
    text: "車頂紅燈亮了。阿嬤去急診了。",
    kind: "ambulance",
    cause: "scooter",
    description: "機車騎士佔用了歐告所在的路線。",
  },
};
