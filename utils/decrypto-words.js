// 已核实实体卡、出版方公开译词与项目精选补充词；来源见 research/decrypto/word-sources.md.
import { EXTRA_WORD_DECKS } from './decrypto-extra-words.js';
// Sources and limitations are documented in research/decrypto/word-sources.md.
export const PUBLISHER_WORD_DECKS = [
  {
    id: 'base-examples', name: '原版规则示例',
    words: ['黑色', '蜻蜓', '鸡尾酒', '墨西哥草帽', '蝎子', '骨头', '太阳', '梦', '被诅咒的', '地点'],
  },
  {
    id: 'base-physical-photos', name: '原版实体卡实拍译词',
    words: ['银行', '午餐', '恐怖', '雪橇', '雷暴', '军队', '得克萨斯州', '爱尔兰小妖精'],
  },
  {
    id: 'anniversary-physical-photos', name: '五周年实体卡实拍与译词',
    words: ['拉链', '威胁', '信念', '等候室', '现场演唱会', '自动售货机'],
  },
  {
    id: 'free-2019', name: '官方免费补充词卡 2019',
    words: [
      '凯撒', '阿凡达', '面条', '星际迷航', '毕加索', '帝国', '莫扎特', '迈克尔·杰克逊',
      '电视剧', '角斗士', '熊猫', '教父', '闪电', '泰坦尼克号', 'PlayStation', '哥特式',
      '塔伦蒂诺', '星座', '小马', 'YouTube', '船', '美国', '十字路口', '欧洲',
      '万圣节', '好莱坞', '弹性', '鲨鱼', '卡拉OK', '香肠', '圣诞节', '守护者',
      '达尔文', '剪刀', '哈利·波特', '微软', '银河', '香槟', '丘比特', '野生动物园',
      '瓷器', '终结者', '空手道', '珠穆朗玛峰', '复活节', '拉斯维加斯', '仙女', '墨西哥',
      '核能', '灰姑娘', '花生', '出租车', '马里奥', '史莱克', '喜剧', '维京人',
      '手术', '美洲狮', '探戈', '瑞士', '循环', '恶魔岛', '乐高', '烟雾',
      '宝可梦', '绿巨人', '德古拉', '泰山', '电力', '哥斯拉', '小丑', '兰博',
      '亚马逊', '工具', '火枪手', '极地', '任天堂', '网球', '朗姆酒', '台球',
      '生日', '雷鬼音乐', '福尔摩斯', '肥料', '鳄鱼', '猫王', '甘地', '史蒂文·斯皮尔伯格',
      '弗兰肯斯坦', '洛奇', '芭比', '黑客帝国', 'Facebook', '手榴弹', '大富翁', '克娄巴特拉',
    ],
  },
  {
    id: 'free-2020', name: '官方免费补充词卡 2020',
    words: ['赌场', 'J.K.罗琳', '仙人掌', '斯蒂芬·霍金', '达斯·维达', '比基尼', '巴黎', '旋风',
      '宇宙大爆炸', '蜘蛛侠', '克苏鲁', '德古拉', '杜松子酒', '回旋镖', '刺客', '和服'],
  },
];

export const PUBLISHER_WORDS = [...new Set(PUBLISHER_WORD_DECKS.flatMap(deck => deck.words))];
export const CURATED_WORDS = [...new Set(EXTRA_WORD_DECKS.flatMap(deck => deck.words))].filter(word => !PUBLISHER_WORDS.includes(word));
export const WORD_DECKS = [...PUBLISHER_WORD_DECKS, ...EXTRA_WORD_DECKS];
export const BUILTIN_WORDS = [...new Set(WORD_DECKS.flatMap(deck => deck.words))];
