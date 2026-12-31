export const skins = [
  ["mint", "薄荷芽", 0, "#7fe1af"],
  ["peach", "蜜桃", 30, "#ff9fa9"],
  ["lemon", "柠檬", 60, "#fee544"],
  ["berry", "蓝莓", 100, "#829dfc"],
  ["cow", "奶牛", 150, "#fff"],
  ["night", "星夜", 220, "#423790"],
  ["aurora", "极光", 300, "#24dcdc"],
] as const;
export type Skin = (typeof skins)[number];
