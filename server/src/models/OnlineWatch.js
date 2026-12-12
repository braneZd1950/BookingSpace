import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * One redeem per membership + workout: first play debits sessionsUsed (if limited).
 */
const onlineWatchSchema = new Schema(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    membershipId: {
      type: Schema.Types.ObjectId,
      ref: 'Membership',
      required: true,
    },
    workoutId: {
      type: Schema.Types.ObjectId,
      ref: 'OnlineWorkout',
      required: true,
    },
    sessionsDebited: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'online_watches',
    timestamps: { createdAt: true, updatedAt: false },
  },
);

onlineWatchSchema.index({ membershipId: 1, workoutId: 1 }, { unique: true });
onlineWatchSchema.index({ userId: 1, tenantId: 1, workoutId: 1 });

export default mongoose.model('OnlineWatch', onlineWatchSchema);
