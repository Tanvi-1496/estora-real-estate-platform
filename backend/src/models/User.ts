import mongoose, { Schema, type Document, type Types } from 'mongoose'
import bcrypt from 'bcryptjs'

export interface IUser extends Document {
  _id: Types.ObjectId
  fullName: string
  email: string
  phone: string
  password: string
  profileImage: string
  profileImageFileId?: string
  role: 'user' | 'admin'
  favorites: Types.ObjectId[]
  isEmailVerified: boolean
  passwordResetToken?: string
  passwordResetExpires?: Date
  passwordChangedAt?: Date
  createdAt: Date
  updatedAt: Date
  comparePassword(candidate: string): Promise<boolean>
}

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [80, 'Full name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
      maxlength: [20, 'Phone number is too long'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    profileImage: {
      type: String,
      default: '',
    },
    profileImageFileId: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    favorites: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Property',
      },
    ],
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.password
        delete ret.passwordResetToken
        delete ret.passwordResetExpires
        delete ret.passwordChangedAt
        delete ret.profileImageFileId
        delete ret.__v
        return ret
      },
    },
  }
)

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return
  const salt = await bcrypt.genSalt(12)
  this.password = await bcrypt.hash(this.password, salt)
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000)
  }
})

userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password)
}

export const User: mongoose.Model<IUser> =
  (mongoose.models.User as mongoose.Model<IUser> | undefined) || mongoose.model<IUser>('User', userSchema)
