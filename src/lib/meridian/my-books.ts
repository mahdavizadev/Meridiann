import type { Book } from "./planner";

const LIST = "ریه:242 قلب:470 روماتو:243 غدد:284 گوارش:266 نفرو:281 هماتو:300 زنان_۱:366 زنان_۲:277 اطفال_۱:306 اطفال_۲:281 اطفال_۳:370 جراحی_۱:265 جراحی_۲:290 جراحی_۳:290 چشم:250 فارما:274 رادیو:281 نورو:264 ارو:264 عفونی:432 اپیدمیو:272 ENT:291 پوست:246 پاتو:428 روان:362 ارتوپدی:327";

/** The owner's books in study order. Used only while the book list is empty. */
export const MY_BOOKS: Book[] = LIST.split(" ").map((item, i) => {
  const [name, last] = item.split(":");
  return { id: `my-${i + 1}`, name: name!.replace("_", " "), first: 1, last: Number(last), skip: "", hard: false, early: false };
});
