export type Kind =
  | "flip" | "reverse" | "typing" | "choice" | "cloze" | "listen"
  | "speak" | "spelling" | "dictation" | "write" | "match" | "speed";

export type Method = {
  name: string;
  desc: string;
  kinds: Kind[];                    // mashq turlari (kartalar aylanib turadi)
  source?: "all" | "due" | "wrong"; // qaysi so'zlardan olinadi
  limit?: number;                   // bir seansdagi kartalar soni (default 15)
  srs?: boolean;                    // true bo'lsa baholash intervalga ta'sir qiladi
  prompt?: string;                  // "write" turi uchun topshiriq matni
  hint?: string;
  setsExample?: boolean;            // yozilgan gap so'zning example maydoniga ham tushadi
};

const m = (name: string, desc: string, kinds: Kind[], extra: Partial<Method> = {}): Method =>
  ({ name, desc, kinds, ...extra });
const w = (name: string, desc: string, prompt: string, extra: Partial<Method> = {}) =>
  m(name, desc, ["write"], { prompt, ...extra });

export const methods: Method[] = [
  m("Flashcards", "Ikki tomonlama kartalar orqali eslash.", ["flip"]),
  m("Active Recall", "Javobni ko‘rmasdan xotiradan chaqirish.", ["flip"], { hint: "Avval javobni o‘zingizcha ayting, keyin kartani oching." }),
  m("Spaced Repetition", "So‘zlarni belgilangan oraliqlarda qaytarish.", ["flip"], { source: "due", srs: true, limit: 50 }),
  m("Typing Practice", "Tarjimaga qarab inglizcha so‘zni yozish.", ["typing"]),
  m("Multiple Choice", "Variantlardan to‘g‘ri tarjimani tanlash.", ["choice"]),
  m("Listening Recall", "So‘zni eshitib, ma’nosini eslash.", ["listen"]),
  m("Pronunciation", "So‘zni ovoz chiqarib talaffuz qilish.", ["speak"], { hint: "So‘zni ovoz chiqarib 3 marta ayting." }),
  w("Image Association", "So‘zni rasm yoki tasvir bilan bog‘lash.", "Bu so‘z qaysi rasm yoki sahnani eslatadi? Tasvirlab yozing."),
  w("Example Sentence", "So‘z bilan o‘z gapingizni tuzish.", "Shu so‘z bilan o‘zingizning gapingizni yozing.", { setsExample: true }),
  m("Cloze Test", "Gapdagi tushirib qoldirilgan so‘zni topish.", ["cloze"]),
  m("Word Matching", "Inglizcha va o‘zbekcha juftliklarni moslash.", ["match"]),
  m("Speed Round", "Vaqt chegarasida tezkor javob berish.", ["speed"], { limit: 20, hint: "Har savolga 8 soniya." }),
  m("Reverse Cards", "O‘zbekchadan inglizchaga eslash.", ["reverse"]),
  w("Word Families", "Bir ildizdan yasalgan so‘zlarni o‘rganish.", "Shu ildizdan yasalgan so‘zlarni yozing (masalan: act → action, active)."),
  w("Synonyms", "Sinonimlar orqali ma’noni mustahkamlash.", "Ma’nodosh (sinonim) so‘zlarni yozing."),
  w("Antonyms", "Qarama-qarshi ma’nolarni topish.", "Qarama-qarshi ma’noli (antonim) so‘zlarni yozing."),
  w("Context Learning", "So‘zni kontekst ichida tushunish.", "So‘z qayerda uchragan? Kitob, film yoki suhbatdan gapni yozing."),
  m("Spelling Bee", "Imlo va harflar tartibini mashq qilish.", ["spelling"]),
  w("Sentence Builder", "Berilgan so‘zlardan gap tuzish.", "Shu so‘z qatnashgan uzunroq, 2 qismli gap tuzing."),
  m("Daily Challenge", "Har kungi kichik topshiriq.", ["choice", "typing", "reverse", "listen", "cloze"], { limit: 10 }),
  w("Memory Palace", "So‘zni tanish joy yoki obrazga bog‘lash.", "So‘zni uyingiz yoki tanish joyingizdagi biror narsaga bog‘lang. Qayerda turibdi?"),
  w("Mind Map", "Mavzu bo‘yicha so‘zlar xaritasini tuzish.", "Shu so‘z bilan bog‘liq 3–5 ta so‘zni yozing (vergul bilan)."),
  w("Chunking", "So‘zlarni kichik guruhlarga ajratish.", "Bu so‘zni qaysi mavzu guruhiga qo‘shasiz? (masalan: Travel, Food…)"),
  m("Interleaving", "Turli mavzu va metodlarni aralashtirish.", ["flip", "choice", "typing", "reverse", "listen", "cloze", "spelling"], { limit: 20 }),
  w("Dual Coding", "Matn va vizual belgini birga ishlatish.", "So‘zga mos emoji yoki oddiy belgi qo‘ying va nima uchun ekanini yozing."),
  w("Elaboration", "So‘z nima uchun va qayerda ishlatilishini izohlash.", "Bu so‘z qayerda va nima uchun ishlatiladi? O‘z so‘zlaringiz bilan izohlang."),
  w("Teach Back", "So‘zni boshqaga tushuntirgandek aytish.", "Do‘stingizga bu so‘zni qanday tushuntirgan bo‘lardingiz? Yozing."),
  m("Translation Drill", "Ikki yo‘nalishda tarjima qilish.", ["typing", "choice"]),
  m("Dictation", "Eshitilgan so‘zni yozib olish.", ["dictation"]),
  m("Error Review", "Xato qilingan so‘zlarni qayta mashq qilish.", ["typing", "choice", "flip"], { source: "wrong", hint: "Faqat mashqlarda xato qilgan so‘zlaringiz. To‘g‘ri javob xatoni kamaytiradi." }),
];
