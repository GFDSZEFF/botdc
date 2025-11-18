const fs = require("fs");
const { Client, GatewayIntentBits, EmbedBuilder, Routes, REST } = require("discord.js");
require("dotenv").config();

// konfiguracja
const TOKEN = process.env.TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID;
const DATA_FILE = "data.json";

let data = {};
if (fs.existsSync(DATA_FILE)) {
    data = JSON.parse(fs.readFileSync(DATA_FILE));
}

// funkcje pomocnicze
function saveData() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// klient
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// rejestracja komend slash
const rest = new REST({ version: "10" }).setToken(TOKEN);

const commands = [
    {
        name: "partnerstwa",
        description: "Sprawdza liczbę partnerstw użytkownika",
        options: [
            {
                name: "user",
                description: "Użytkownik",
                type: 6,
                required: true
            }
        ]
    },
    {
        name: "partnerstwa-reset",
        description: "Resetuje licznik partnerstw użytkownika",
        options: [
            {
                name: "user",
                description: "Użytkownik",
                type: 6,
                required: true
            }
        ]
    },
    {
        name: "partnerstwa-top",
        description: "Ranking TOP partnerstw"
    }
];

async function registerCommands() {
    await rest.put(
        Routes.applicationCommands("1440112854391984171"), // <-- PODSTAW ID APLIKACJI
        { body: commands }
    );
    console.log("✔ Komendy zarejestrowane");
}

// obsługa komend
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === "partnerstwa") {
        const user = interaction.options.getUser("user");
        const count = data[user.id] || 0;

        const embed = new EmbedBuilder()
            .setTitle("📊 Statystyki partnerstw")
            .addFields({ name: "Użytkownik", value: `${user}`, inline: true })
            .addFields({ name: "Partnerstwa", value: `${count}`, inline: true })
            .setColor("Blue");

        return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (interaction.commandName === "partnerstwa-reset") {
        const user = interaction.options.getUser("user");
        data[user.id] = 0;
        saveData();

        return interaction.reply(`🔄 Licznik partnerstw dla ${user} został zresetowany.`);
    }

    if (interaction.commandName === "partnerstwa-top") {
        const sorted = Object.entries(data)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        const description = sorted.length
            ? sorted.map(([id, count], i) => `**${i + 1}.** <@${id}> — ${count}`).join("\n")
            : "Brak danych.";

        const embed = new EmbedBuilder()
            .setTitle("🏆 TOP Partnerstwa")
            .setDescription(description)
            .setColor("Gold");

        return interaction.reply({ embeds: [embed] });
    }
});

// obsługa partnerstw
client.on("messageCreate", async message => {
    if (message.author.bot) return;
    if (message.channel.id !== CHANNEL_ID) return;

    // sprawdzenie linku
    const regex = /(discord\.gg\/[a-zA-Z0-9]+)/i;
    if (!regex.test(message.content)) return;

    // naliczanie
    if (!data[message.author.id]) data[message.author.id] = 0;
    data[message.author.id]++;
    saveData();

    const count = data[message.author.id];

    const embed = new EmbedBuilder()
        .setTitle("🤝 Nowe partnerstwo!")
        .setDescription(
            `Dziękujemy za kolejne partnerstwo ${message.author}!\n` +
            `Zrobiłeś już **${count}** partnerstw, oby tak dalej! 🎉`
        )
        .setColor("Green")
        .setTimestamp();

    message.channel.send({ embeds: [embed] });
});

// start
client.login(TOKEN);
registerCommands();
