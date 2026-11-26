
import { InlineKeyboard } from "grammy";
import fs from "node:fs";

const FILE = "./arena-data.json";
const ADMIN = process.env.ADMIN_ID || "7545584096";

function load() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return { tournaments: [], nextId: 1 };
  }
}

function save(db) {
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

const menu = new InlineKeyboard()
  .text("🔥 Free Fire", "ff").row()
  .text("⚽ FC Mobile", "fc").row()
  .text("🏆 Barcha turnirlar", "all").row()
  .text("👤 Mening profilim", "profile");

export function registerCommands(bot) {

  bot.command("start", ctx =>
    ctx.reply(
      "🏆 ARENA UZ\n\n" +
      "Turnirlar olamiga xush kelibsiz!\n\n" +
      "O'yinni tanlang:",
      { reply_markup: menu }
    )
  );

  bot.command("help", ctx =>
    ctx.reply(
      "/start - Bosh menyu\n" +
      "/tournaments - Turnirlar\n" +
      "/myid - Telegram ID\n\n" +
      "ADMIN:\n" +
      "/newff Nomi | Sana | Joy | Sovrin\n" +
      "/newfc Nomi | Sana | Joy | Sovrin\n" +
      "/close ID"
    )
  );

  bot.command("myid", ctx =>
    ctx.reply("🆔 ID: " + ctx.from.id)
  );

  async function show(ctx, game = null) {
    const db = load();
    const list = db.tournaments.filter(t =>
      t.status === "open" && (!game || t.game === game)
    );

    if (!list.length) {
      return ctx.reply("Hozircha turnirlar mavjud emas.");
    }

    for (const t of list) {
      await ctx.reply(
        `🏆 ${t.name}\n\n` +
        `🎮 ${t.game}\n` +
        `📅 ${t.date}\n` +
        `👥 ${t.players.length}/${t.slots}\n` +
        `🎁 Sovrin: ${t.prize}\n` +
        `🆔 ID: ${t.id}`,
        {
          reply_markup: new InlineKeyboard()
            .text("✅ Qatnashish", `join_${t.id}`)
        }
      );
    }
  }

  bot.command("tournaments", ctx => show(ctx));

  bot.callbackQuery("ff", async ctx => {
    await ctx.answerCallbackQuery();
    await show(ctx, "Free Fire");
  });

  bot.callbackQuery("fc", async ctx => {
    await ctx.answerCallbackQuery();
    await show(ctx, "FC Mobile");
  });

  bot.callbackQuery("all", async ctx => {
    await ctx.answerCallbackQuery();
    await show(ctx);
  });

  bot.callbackQuery("profile", async ctx => {
    await ctx.answerCallbackQuery();
    const db = load();

    const joined = db.tournaments.filter(t =>
      t.players.includes(ctx.from.id)
    );

    await ctx.reply(
      `👤 PROFIL\n\n` +
      `Ism: ${ctx.from.first_name}\n` +
      `ID: ${ctx.from.id}\n` +
      `Turnirlar: ${joined.length}`
    );
  });

  bot.callbackQuery(/^join_(\d+)$/, async ctx => {
    const db = load();
    const id = Number(ctx.match[1]);
    const t = db.tournaments.find(x => x.id === id);

    if (!t || t.status !== "open") {
      return ctx.answerCallbackQuery({
        text: "Turnir yopilgan yoki topilmadi!",
        show_alert: true
      });
    }

    if (t.players.includes(ctx.from.id)) {
      return ctx.answerCallbackQuery({
        text: "Siz oldin yozilgansiz!",
        show_alert: true
      });
    }

    if (t.players.length >= t.slots) {
      return ctx.answerCallbackQuery({
        text: "Bo'sh joy qolmagan!",
        show_alert: true
      });
    }

    t.players.push(ctx.from.id);
    save(db);

    await ctx.answerCallbackQuery({
      text: "Muvaffaqiyatli ro'yxatdan o'tdingiz!"
    });

    await ctx.reply(
      `🎉 Siz ${t.name} turniriga yozildingiz!`
    );
  });

  function create(ctx, game) {
    if (!ADMIN || String(ctx.from.id) !== ADMIN) {
      return ctx.reply("⛔ Faqat admin uchun!");
    }

    const parts = String(ctx.match)
      .split("|").map(x => x.trim());

    if (parts.length !== 4 || parts.some(x => !x)) {
      return ctx.reply(
        "Format:\nNomi | Sana | Joylar | Sovrin"
      );
    }

    const [name, date, slotsText, prize] = parts;
    const slots = Number(slotsText);

    if (!Number.isInteger(slots) || slots < 1) {
      return ctx.reply("Joylar soni noto'g'ri!");
    }

    const db = load();

    const t = {
      id: db.nextId++,
      name,
      game,
      date,
      slots,
      prize,
      players: [],
      status: "open"
    };

    db.tournaments.push(t);
    save(db);

    return ctx.reply(
      `✅ TURNIR YARATILDI!\n\n` +
      `🏆 ${name}\n🎮 ${game}\n🆔 ID: ${t.id}`
    );
  }

  bot.command("newff", ctx => create(ctx, "Free Fire"));
  bot.command("newfc", ctx => create(ctx, "FC Mobile"));

  bot.command("close", ctx => {
    if (!ADMIN || String(ctx.from.id) !== ADMIN) {
      return ctx.reply("⛔ Faqat admin uchun!");
    }

    const id = Number(ctx.match);
    const db = load();
    const t = db.tournaments.find(x => x.id === id);

    if (!t) return ctx.reply("Turnir topilmadi!");

    t.status = "closed";
    save(db);

    return ctx.reply(`🔒 ${t.name} turniri yopildi.`);
  });

  bot.command("admin", ctx => {
    if (!ADMIN || String(ctx.from.id) !== ADMIN) {
      return ctx.reply("⛔ Ruxsat yo'q!");
    }

    return ctx.reply(
      "👑 ARENA UZ ADMIN PANEL\n\n" +
      "/newff - Free Fire turniri\n" +
      "/newfc - FC Mobile turniri\n" +
      "/close ID - Turnirni yopish\n" +
      "/tournaments - Turnirlar"
    );
  });
      }
