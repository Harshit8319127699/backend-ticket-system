const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const User = require('../models/User');

async function createTicket(customerId, subject, description, getOnlineAgentIds, io) {
  const ticket = await Ticket.create({
    customerId: new mongoose.Types.ObjectId(customerId),
    subject,
    description,
    status: 'OPEN',
  });

  const onlineAgentIds = getOnlineAgentIds ? await getOnlineAgentIds() : [];
  if (onlineAgentIds.length > 0) {
    const assigned = await tryAssignTicket(ticket._id, onlineAgentIds, io);
    if (assigned) {
      const updated = await Ticket.findById(ticket._id)
        .populate('customerId', 'email')
        .populate('agentId', 'email');
      return updated;
    }
  }

  return ticket;
}

async function tryAssignTicket(ticketId, onlineAgentIds, io) {
  const agentObjectIds = onlineAgentIds.map((id) => new mongoose.Types.ObjectId(id));

  const agent = await User.findOneAndUpdate(
    {
      _id: { $in: agentObjectIds },
      role: 'AGENT',
      currentTicketId: null,
    },
    { $set: { currentTicketId: ticketId } },
    { new: true }
  );

  if (!agent) {
    return false;
  }

  const ticket = await Ticket.findOneAndUpdate(
    { _id: ticketId, status: 'OPEN' },
    { $set: { status: 'ASSIGNED', agentId: agent._id } },
    { new: true }
  );

  if (!ticket) {
    await User.findByIdAndUpdate(agent._id, { $set: { currentTicketId: null } });
    return false;
  }

  if (io) {
    const populated = await Ticket.findById(ticketId)
      .populate('customerId', 'email')
      .populate('agentId', 'email');
    io.to(`user:${agent._id}`).emit('ticket:assigned', populated);
    io.to(`user:${ticket.customerId}`).emit('ticket:statusUpdated', populated);
  }
  return true;
}

async function listTickets(userId, role) {
  const filter = role === 'CUSTOMER' ? { customerId: userId } : { agentId: userId };
  return Ticket.find(filter)
    .populate('customerId', 'email')
    .populate('agentId', 'email')
    .sort({ createdAt: -1 })
    .lean();
}

async function resolveTicket(ticketId, agentId, io) {
  const ticket = await Ticket.findOne({
    _id: ticketId,
    agentId: new mongoose.Types.ObjectId(agentId),
    status: 'ASSIGNED',
  });
  if (!ticket) {
    const err = new Error('Ticket not found or not assigned to you');
    err.statusCode = 404;
    throw err;
  }

  ticket.status = 'RESOLVED';
  await ticket.save();

  await User.findByIdAndUpdate(agentId, { $set: { currentTicketId: null } });

  const populated = await Ticket.findById(ticketId)
    .populate('customerId', 'email')
    .populate('agentId', 'email');

  if (io) {
    io.to(`user:${ticket.customerId}`).emit('ticket:statusUpdated', populated);
  }

  return populated;
}

module.exports = {
  createTicket,
  listTickets,
  resolveTicket,
};
