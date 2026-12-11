const mongoose = require('mongoose');
const { ISSUE_TYPES, ISSUE_STATUSES, ISSUE_PRIORITIES } = require('../utils/constants');

const issueSchema = new mongoose.Schema(
  {
    issueKey: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Issue title must be at least 3 characters'],
      maxlength: [200, 'Issue title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
      default: '',
    },
    type: {
      type: String,
      enum: Object.values(ISSUE_TYPES),
      default: ISSUE_TYPES.TASK,
    },
    status: {
      type: String,
      enum: Object.values(ISSUE_STATUSES),
      default: ISSUE_STATUSES.TODO,
    },
    priority: {
      type: String,
      enum: Object.values(ISSUE_PRIORITIES),
      default: ISSUE_PRIORITIES.MEDIUM,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

issueSchema.pre('save', function syncResolvedAt(next) {
  if (this.status === ISSUE_STATUSES.DONE) {
    if (!this.resolvedAt) {
      this.resolvedAt = new Date();
    }
  } else if (this.resolvedAt) {
    this.resolvedAt = null;
  }
  next();
});

issueSchema.index({ project: 1, status: 1 });
issueSchema.index({ project: 1, priority: 1 });
issueSchema.index({ project: 1, resolvedAt: 1 });
issueSchema.index({ project: 1, updatedAt: -1 });
issueSchema.index({ assignee: 1, status: 1 });
issueSchema.index({ createdAt: -1 });

const Issue = mongoose.model('Issue', issueSchema);

module.exports = Issue;
