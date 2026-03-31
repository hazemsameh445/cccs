require('dotenv').config();
const { 
    Client, 
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    EmbedBuilder, 
    ActionRowBuilder, 
    StringSelectMenuBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    ModalBuilder, 
    TextInputBuilder, 
    TextInputStyle 
} = require('discord.js');

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// ================== طرق الدفع ==================
let paymentMethods = [
    {
        name: "بنك الراجحي",
        info: "رقم الحساب:\n`458000010006080939293`\n\nالايبان:\n`SA11 8000 0458 6080 1093 9293`"
    }
];

// ================== تسجيل السلاش ==================
const commands = [
    new SlashCommandBuilder().setName('sendpanel').setDescription('ارسال بانل الدفع'),
    new SlashCommandBuilder().setName('ownerpanel').setDescription('لوحة تحكم الاونر')
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

client.once('ready', async () => {
    console.log(`✅ Logged in as ${client.user.tag}`);

    try {
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );
        console.log("✅ تم تسجيل السلاش كوماند");
    } catch (err) {
        console.error(err);
    }
});

// ================== فحص الصلاحية ==================
function isOwner(interaction) {
    return (
        interaction.user.id === process.env.OWNER_ID ||
        interaction.member.roles.cache.has(process.env.OWNER_ROLE_ID)
    );
}

// ================== التعامل مع الاوامر ==================
client.on('interactionCreate', async interaction => {

    // ===== SLASH =====
    if (interaction.isChatInputCommand()) {

        if (interaction.commandName === 'sendpanel') {

            const embed = new EmbedBuilder()
                .setTitle("طرق الدفع")
                .setDescription("هاذي قائمة طرق الدفع، يرجى الالتزام بها");

            const menu = new StringSelectMenuBuilder()
                .setCustomId('payment_select')
                .setPlaceholder('اختر طريقة الدفع');

            paymentMethods.forEach(method => {
                menu.addOptions({
                    label: method.name,
                    value: method.name
                });
            });

            const row = new ActionRowBuilder().addComponents(menu);

            await interaction.reply({ embeds: [embed], components: [row] });
        }

        if (interaction.commandName === 'ownerpanel') {

            if (!isOwner(interaction))
                return interaction.reply({ content: "❌ ليس لديك صلاحية", ephemeral: true });

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('add_payment')
                    .setLabel('إضافة طريقة دفع')
                    .setStyle(ButtonStyle.Success),

                new ButtonBuilder()
                    .setCustomId('delete_payment')
                    .setLabel('حذف طريقة دفع')
                    .setStyle(ButtonStyle.Danger)
            );

            await interaction.reply({ content: "لوحة التحكم", components: [row], ephemeral: true });
        }
    }

    // ===== SELECT MENU =====
    if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'payment_select') {

            const method = paymentMethods.find(m => m.name === interaction.values[0]);

            await interaction.reply({
                content: `📌 معلومات ${method.name}:\n${method.info}`,
                ephemeral: true
            });
        }
    }

    // ===== BUTTONS =====
    if (interaction.isButton()) {

        if (!isOwner(interaction))
            return interaction.reply({ content: "❌ ليس لديك صلاحية", ephemeral: true });

        if (interaction.customId === 'add_payment') {

            const modal = new ModalBuilder()
                .setCustomId('add_modal')
                .setTitle('إضافة طريقة دفع');

            const nameInput = new TextInputBuilder()
                .setCustomId('name')
                .setLabel('اسم الطريقة')
                .setStyle(TextInputStyle.Short);

            const infoInput = new TextInputBuilder()
                .setCustomId('info')
                .setLabel('المعلومات')
                .setStyle(TextInputStyle.Paragraph);

            modal.addComponents(
                new ActionRowBuilder().addComponents(nameInput),
                new ActionRowBuilder().addComponents(infoInput)
            );

            await interaction.showModal(modal);
        }

        if (interaction.customId === 'delete_payment') {

            paymentMethods.pop();

            await interaction.reply({
                content: "✅ تم حذف آخر طريقة دفع",
                ephemeral: true
            });
        }
    }

    // ===== MODAL =====
    if (interaction.isModalSubmit()) {

        if (!isOwner(interaction))
            return interaction.reply({ content: "❌ ليس لديك صلاحية", ephemeral: true });

        if (interaction.customId === 'add_modal') {

            const name = interaction.fields.getTextInputValue('name');
            const info = interaction.fields.getTextInputValue('info');

            paymentMethods.push({ name, info });

            await interaction.reply({
                content: "✅ تم إضافة طريقة الدفع",
                ephemeral: true
            });
        }
    }

});

client.login(process.env.TOKEN);