import mongoose, { Schema, type Document, type Types } from 'mongoose'

export const PROPERTY_TYPES = ['Apartment', 'Villa', 'Independent House', 'Plot', 'Penthouse'] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const LISTING_TYPES = ['sale', 'rent'] as const
export type ListingType = (typeof LISTING_TYPES)[number]

export const PROPERTY_STATUSES = ['active', 'draft', 'sold', 'rented'] as const
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number]

export const FURNISHING_TYPES = ['Unfurnished', 'Semi-furnished', 'Fully furnished', 'Not applicable'] as const
export type FurnishingType = (typeof FURNISHING_TYPES)[number]

export interface IPropertyImage {
  url: string
  fileId?: string
}

export interface IPropertyLocation {
  city: string
  locality: string
  address: string
  pincode: string
}

export interface IProperty extends Document {
  _id: Types.ObjectId
  title: string
  description: string
  propertyType: PropertyType
  listingType: ListingType
  price: number
  maintenance: number
  negotiable: boolean
  location: IPropertyLocation
  bedrooms: number
  bathrooms: number
  area: number
  furnishing: FurnishingType
  floor: string
  parking: string
  amenities: string[]
  images: IPropertyImage[]
  featured: boolean
  owner: Types.ObjectId
  status: PropertyStatus
  createdAt: Date
  updatedAt: Date
}

const propertyImageSchema = new Schema<IPropertyImage>(
  {
    url: { type: String, required: true, trim: true },
    fileId: { type: String, trim: true },
  },
  { _id: false }
)

const propertyLocationSchema = new Schema<IPropertyLocation>(
  {
    city: { type: String, required: true, trim: true, maxlength: 60 },
    locality: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    pincode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9]\d{5}$/, 'Please enter a valid 6-digit Indian PIN code'],
    },
  },
  { _id: false }
)

const propertySchema = new Schema<IProperty>(
  {
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    propertyType: {
      type: String,
      required: true,
      enum: PROPERTY_TYPES,
    },
    listingType: {
      type: String,
      required: true,
      enum: LISTING_TYPES,
    },
    price: {
      type: Number,
      required: true,
      min: [1, 'Price must be greater than zero'],
    },
    maintenance: {
      type: Number,
      default: 0,
      min: [0, 'Maintenance cannot be negative'],
    },
    negotiable: {
      type: Boolean,
      default: false,
    },
    location: {
      type: propertyLocationSchema,
      required: true,
    },
    bedrooms: {
      type: Number,
      default: 0,
      min: [0, 'Bedrooms cannot be negative'],
      max: [25, 'Bedrooms value is unrealistic'],
    },
    bathrooms: {
      type: Number,
      default: 0,
      min: [0, 'Bathrooms cannot be negative'],
      max: [25, 'Bathrooms value is unrealistic'],
    },
    area: {
      type: Number,
      required: true,
      min: [1, 'Area must be greater than zero'],
    },
    furnishing: {
      type: String,
      default: 'Semi-furnished',
      enum: FURNISHING_TYPES,
    },
    floor: {
      type: String,
      default: 'Not applicable',
      trim: true,
      maxlength: 60,
    },
    parking: {
      type: String,
      default: 'None',
      trim: true,
      maxlength: 60,
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [propertyImageSchema],
      default: [],
      validate: {
        validator: (val: IPropertyImage[]) => val.length <= 4,
        message: 'A property can have at most 4 images',
      },
    },
    featured: {
      type: Boolean,
      default: false,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: PROPERTY_STATUSES,
      default: 'active',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v
        return ret
      },
    },
  }
)

propertySchema.index({ status: 1, listingType: 1, propertyType: 1, price: 1 })
propertySchema.index({ 'location.city': 1, 'location.locality': 1 })
propertySchema.index({ owner: 1, createdAt: -1 })
propertySchema.index({ featured: -1, createdAt: -1 })
propertySchema.index({
  title: 'text',
  description: 'text',
  'location.city': 'text',
  'location.locality': 'text',
  'location.address': 'text',
})

export const Property: mongoose.Model<IProperty> =
  (mongoose.models.Property as mongoose.Model<IProperty> | undefined) ||
  mongoose.model<IProperty>('Property', propertySchema)
