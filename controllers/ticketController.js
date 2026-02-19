const ticketService = require('../services/ticketService');

async function create(req, res, next) {
  try {
    const { subject, description } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ message: 'Subject and description are required' });
    }
    const getOnlineAgentIds = req.app.get('getOnlineAgentIds');
    const io = req.app.get('io');
    const ticket = await ticketService.createTicket(
      req.user.id,
      subject,
      description,
      getOnlineAgentIds,
      io
    );
    res.status(201).json(ticket);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const tickets = await ticketService.listTickets(req.user.id, req.user.role);
    res.json(tickets);
  } catch (err) {
    next(err);
  }
}

async function resolve(req, res, next) {
  try {
    const { id } = req.params;
    const io = req.app.get('io');
    const ticket = await ticketService.resolveTicket(id, req.user.id, io);
    res.json(ticket);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
}

module.exports = { create, list, resolve };
