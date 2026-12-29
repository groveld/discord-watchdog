const { PermissionsBitField } = require('discord.js');

function hasKickPermission(guildMember) {
  if (!guildMember) {
    return false;
  }
  if (typeof guildMember.hasPermission === 'function') {
    return guildMember.hasPermission('KICK_MEMBERS');
  }
  if (guildMember.permissions && typeof guildMember.permissions.has === 'function') {
    const flag = PermissionsBitField && PermissionsBitField.Flags
      ? PermissionsBitField.Flags.KickMembers
      : 'KICK_MEMBERS';
    return guildMember.permissions.has(flag);
  }
  return false;
}

function resolveMember(guild, mentions, user) {
  if (typeof guild.member === 'function') {
    return guild.member(user);
  }
  if (guild.members && guild.members.cache && typeof guild.members.cache.get === 'function') {
    return guild.members.cache.get(user.id);
  }
  if (mentions.members && typeof mentions.members.first === 'function') {
    return mentions.members.first();
  }
  return null;
}

module.exports = {
  name: 'kick',
  description: 'Tag a member and kick them (but not really).',
  guildOnly: true,
  execute(message) {
    if (!message.guild) {
      return message.reply('this command can only be used in a server!');
    }

    if (!hasKickPermission(message.member)) {
      return message.reply('you do not have permission to kick members!');
    }

    if (!message.mentions.users.size) {
      return message.reply('you need to tag a user in order to kick them!');
    }

    const user = message.mentions.users.first();
    const member = resolveMember(message.guild, message.mentions, user);

    if (!member) {
      return message.reply('that user is not in this server!');
    }

    if (message.author && user.id === message.author.id) {
      return message.reply('you cannot kick yourself!');
    }

    const ownerId = message.guild.ownerId || message.guild.ownerID;
    if (ownerId && member.id === ownerId) {
      return message.reply('you cannot kick the server owner!');
    }

    const isOwner = ownerId && message.member && message.member.id === ownerId;
    if (
      !isOwner
      && message.member.roles
      && message.member.roles.highest
      && member.roles
      && member.roles.highest
      && member.roles.highest.comparePositionTo(message.member.roles.highest) >= 0
    ) {
      return message.reply('you cannot kick a member with an equal or higher role than yours!');
    }

    if (member.kickable === false) {
      return message.reply(`I was unable to kick ${user.username}. Check if their roles are higher then mine or if they have administrative permissions!`);
    }

    return member
      .kick('Optional reason that will display in the audit logs')
      .then(() => {
        // We let the message author know we were able to kick the person
        message.reply(`Successfully kicked ${user.username}`);
      })
      .catch(err => {
        // An error happened
        // This is generally due to the bot not being able to kick the member,
        // either due to missing permissions or role hierarchy
        message.reply(`I was unable to kick ${user.username}. Check if their roles are higher then mine or if they have administrative permissions!`);
        // Log the error
        console.error(err);
      });
  },
};
