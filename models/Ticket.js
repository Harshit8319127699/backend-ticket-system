const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['OPEN', 'ASSIGNED', 'RESOLVED'],
      default: 'OPEN',
    },
    subject: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

ticketSchema.index({ status: 1 });
ticketSchema.index({ customerId: 1 });
ticketSchema.index({ agentId: 1 });

module.exports = mongoose.model('Ticket', ticketSchema);
