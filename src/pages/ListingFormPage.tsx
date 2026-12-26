import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Check, Image as ImageIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import type { PropertyImage } from '../types'
import { propertyService } from '../services/propertyService'
import { Heading } from '../components/common/Heading'
import { Photo } from '../components/common/Photo'
import { usePageMeta } from '../hooks/usePageMeta'
import { AMENITIES_OPTIONS, CITIES, FURNISHING_TYPES, PROPERTY_TYPES, ui } from '../utils/constants'
import { extractApiError, formatMoney } from '../utils/formatters'

const listingSchema = z.object({
  title: z.string().trim().min(3, 'Enter a descriptive title (min 3 characters)').max(120),
  propertyType: z.enum(['Apartment', 'Villa', 'Independent House', 'Plot', 'Penthouse']),
  listingType: z.enum(['sale', 'rent']),
  description: z.string().trim().min(10, 'Add at least 10 characters describing the property').max(3000),
  city: z.string().trim().min(2, 'Select or enter a city'),
  locality: z.string().trim().min(2, 'Enter the locality'),
  address: z.string().trim().min(4, 'Enter the full address'),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code'),
  bedrooms: z.coerce.number().int().min(0).max(25),
  bathrooms: z.coerce.number().int().min(0).max(25),
  area: z.coerce.number().positive('Area must be greater than 0'),
  furnishing: z.enum(['Unfurnished', 'Semi-furnished', 'Fully furnished', 'Not applicable']),
  floor: z.string().trim().max(60),
  parking: z.string().trim().max(60),
  price: z.coerce.number().positive('Price must be greater than 0'),
  maintenance: z.coerce.number().min(0),
  negotiable: z.boolean(),
  amenities: z.array(z.string()),
})

type ListingFormValues = z.infer<typeof listingSchema>

const STEPS = [
  'Basic information',
  'Location',
  'Property details',
  'Pricing',
  'Images',
  'Review & publish',
] as const

const STEP_FIELDS: Record<number, (keyof ListingFormValues)[]> = {
  0: ['title', 'propertyType', 'listingType', 'description'],
  1: ['city', 'locality', 'address', 'pincode'],
  2: ['bedrooms', 'bathrooms', 'area', 'furnishing', 'floor', 'parking'],
  3: ['price', 'maintenance'],
}

export function ListingFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  usePageMeta(isEditing ? 'Edit Property' : 'List Your Property')

  const [step, setStep] = useState(0)
  const [loadingExisting, setLoadingExisting] = useState(isEditing)
  const [submitting, setSubmitting] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [existingImages, setExistingImages] = useState<PropertyImage[]>([])
  const [newFiles, setNewFiles] = useState<Array<{ file: File; preview: string }>>([])

  const {
    register,
    handleSubmit,
    trigger,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ListingFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(listingSchema) as any,
    defaultValues: {
      title: '',
      propertyType: 'Apartment',
      listingType: 'sale',
      description: '',
      city: 'Mumbai',
      locality: '',
      address: '',
      pincode: '',
      bedrooms: 2,
      bathrooms: 2,
      area: 1100,
      furnishing: 'Semi-furnished',
      floor: '',
      parking: '1 covered space',
      price: 10000000,
      maintenance: 0,
      negotiable: false,
      amenities: [],
    },
  })

  useEffect(() => {
    if (!id) return
    let active = true
    propertyService
      .getById(id)
      .then(({ property }) => {
        if (!active) return
        reset({
          title: property.title,
          propertyType: property.propertyType,
          listingType: property.listingType,
          description: property.description,
          city: property.location.city,
          locality: property.location.locality,
          address: property.location.address,
          pincode: property.location.pincode,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          area: property.area,
          furnishing: property.furnishing,
          floor: property.floor,
          parking: property.parking,
          price: property.price,
          maintenance: property.maintenance || 0,
          negotiable: Boolean(property.negotiable),
          amenities: property.amenities || [],
        })
        setExistingImages(property.images || [])
      })
      .catch((err) => {
        toast.error(extractApiError(err, 'Could not load property for editing.'))
        navigate('/dashboard/listings')
      })
      .finally(() => {
        if (active) setLoadingExisting(false)
      })
    return () => {
      active = false
    }
  }, [id, reset, navigate])

  useEffect(() => {
    return () => {
      newFiles.forEach((f) => URL.revokeObjectURL(f.preview))
    }
  }, [newFiles])

  const totalImages = existingImages.length + newFiles.length
  const watchedValues = watch()

  function handleAddFiles(fileList: FileList | null) {
    if (!fileList) return
    setUploadError('')
    const incoming = Array.from(fileList)
    const invalid = incoming.find(
      (f) => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024
    )
    if (invalid) {
      setUploadError('Use JPEG, PNG, or WebP images under 5 MB each.')
      return
    }
    const available = 4 - totalImages
    if (available <= 0) {
      setUploadError('Maximum of 4 images allowed per property.')
      return
    }
    if (incoming.length > available) {
      setUploadError(`Only the first ${available} image(s) were added (4-image limit).`)
    }
    const accepted = incoming.slice(0, available).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }))
    setNewFiles((prev) => [...prev, ...accepted])
  }

  function toggleAmenity(amenity: string) {
    const current = watchedValues.amenities || []
    const next = current.includes(amenity) ? current.filter((a) => a !== amenity) : [...current, amenity]
    setValue('amenities', next)
  }

  async function goNext() {
    setUploadError('')
    if (step < 4) {
      const valid = await trigger(STEP_FIELDS[step])
      if (!valid) return
      setStep((s) => s + 1)
      return
    }
    if (step === 4) {
      if (totalImages === 0) {
        setUploadError('Add at least one property image before continuing.')
        return
      }
      setStep(5)
    }
  }

  async function onSubmit(values: ListingFormValues) {
    if (step < 5) {
      await goNext()
      return
    }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('title', values.title)
      fd.append('propertyType', values.propertyType)
      fd.append('listingType', values.listingType)
      fd.append('description', values.description)
      fd.append('city', values.city)
      fd.append('locality', values.locality)
      fd.append('address', values.address)
      fd.append('pincode', values.pincode)
      fd.append('bedrooms', String(values.bedrooms))
      fd.append('bathrooms', String(values.bathrooms))
      fd.append('area', String(values.area))
      fd.append('furnishing', values.furnishing)
      fd.append('floor', values.floor || 'Not applicable')
      fd.append('parking', values.parking || 'None')
      fd.append('price', String(values.price))
      fd.append('maintenance', String(values.maintenance || 0))
      fd.append('negotiable', String(values.negotiable))
      fd.append('amenities', JSON.stringify(values.amenities))

      if (isEditing) {
        fd.append('keepImages', JSON.stringify(existingImages))
      } else if (existingImages.length > 0) {
        fd.append('imageUrls', JSON.stringify(existingImages))
      }

      newFiles.forEach(({ file }) => fd.append('images', file))

      if (isEditing && id) {
        await propertyService.update(id, fd)
        toast.success('Property updated successfully.')
      } else {
        await propertyService.create(fd)
        toast.success('Property published successfully!')
      }
      navigate('/dashboard/listings')
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to save property listing.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loadingExisting) {
    return (
      <div className={`${ui.wrap} py-12`}>
        <p className="text-muted">Loading property details…</p>
      </div>
    )
  }

  const previewCover = existingImages[0]?.url || newFiles[0]?.preview || '/images/hero.webp'

  return (
    <div className={`${ui.wrap} py-9 sm:py-12`}>
      <Heading
        tag="ESTORA FOR OWNERS"
        title={isEditing ? 'Edit your property' : 'List your property'}
        copy="Share the details that will help someone picture life at your address."
      />

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[230px_minmax(0,1fr)]">
        <ol className={`${ui.panel} flex flex-wrap gap-2 p-3 md:grid`}>
          {STEPS.map((label, i) => (
            <li
              key={label}
              className={`flex items-center gap-2 rounded-md px-2 py-2 ${
                i === step ? 'bg-forest text-white' : 'text-muted'
              }`}
              aria-current={i === step ? 'step' : undefined}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-current text-xs font-semibold">
                {i < step ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className="text-sm font-medium">{label}</span>
            </li>
          ))}
        </ol>

        <form className={`${ui.panel} grid gap-5 p-5 sm:p-7`} onSubmit={handleSubmit(onSubmit as never)}>
          <div>
            <p className="text-muted">
              Step {step + 1} of {STEPS.length}
            </p>
            <h2 className="mt-1 font-editorial text-3xl text-forest">{STEPS[step]}</h2>
          </div>

          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 font-medium sm:col-span-2">
                <span>Property title</span>
                <input className={ui.field} placeholder="e.g. Sunlit 3BHK in Bandra West" {...register('title')} />
                {errors.title && <span className="text-xs text-red-700">{errors.title.message}</span>}
              </label>

              <label className="grid gap-1.5 font-medium">
                <span>Property type</span>
                <select className={ui.field} {...register('propertyType')}>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 font-medium">
                <span>Listing purpose</span>
                <select className={ui.field} {...register('listingType')}>
                  <option value="sale">For Sale</option>
                  <option value="rent">For Rent</option>
                </select>
              </label>

              <label className="grid gap-1.5 font-medium sm:col-span-2">
                <span>Description</span>
                <textarea
                  className={`${ui.field} min-h-28`}
                  placeholder="Describe the layout, natural light, neighborhood connectivity, and highlights…"
                  {...register('description')}
                />
                {errors.description && <span className="text-xs text-red-700">{errors.description.message}</span>}
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 font-medium">
                <span>City</span>
                <select className={ui.field} {...register('city')}>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.city && <span className="text-xs text-red-700">{errors.city.message}</span>}
              </label>

              <label className="grid gap-1.5 font-medium">
                <span>Locality</span>
                <input className={ui.field} placeholder="e.g. Powai" {...register('locality')} />
                {errors.locality && <span className="text-xs text-red-700">{errors.locality.message}</span>}
              </label>

              <label className="grid gap-1.5 font-medium sm:col-span-2">
                <span>Full address</span>
                <input className={ui.field} placeholder="Building / street / landmark" {...register('address')} />
                {errors.address && <span className="text-xs text-red-700">{errors.address.message}</span>}
              </label>

              <label className="grid gap-1.5 font-medium">
                <span>PIN code</span>
                <input className={ui.field} maxLength={6} placeholder="400050" {...register('pincode')} />
                {errors.pincode && <span className="text-xs text-red-700">{errors.pincode.message}</span>}
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 font-medium">
                  <span>Bedrooms</span>
                  <input type="number" min="0" className={ui.field} {...register('bedrooms')} />
                </label>
                <label className="grid gap-1.5 font-medium">
                  <span>Bathrooms</span>
                  <input type="number" min="0" className={ui.field} {...register('bathrooms')} />
                </label>
                <label className="grid gap-1.5 font-medium">
                  <span>Area (sq. ft.)</span>
                  <input type="number" min="1" className={ui.field} {...register('area')} />
                  {errors.area && <span className="text-xs text-red-700">{errors.area.message}</span>}
                </label>
                <label className="grid gap-1.5 font-medium">
                  <span>Furnishing</span>
                  <select className={ui.field} {...register('furnishing')}>
                    {FURNISHING_TYPES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 font-medium">
                  <span>Floor information</span>
                  <input className={ui.field} placeholder="e.g. 8 of 16" {...register('floor')} />
                </label>
                <label className="grid gap-1.5 font-medium">
                  <span>Parking</span>
                  <input className={ui.field} placeholder="e.g. 1 covered space" {...register('parking')} />
                </label>
              </div>

              <div>
                <p className="mb-2 font-medium">Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {AMENITIES_OPTIONS.map((amenity) => {
                    const selected = (watchedValues.amenities || []).includes(amenity)
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        className={`rounded-full border px-3 py-1.5 text-sm transition ${
                          selected
                            ? 'border-forest bg-forest text-white'
                            : 'border-line bg-ivory text-forest hover:border-forest'
                        }`}
                      >
                        {amenity}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 font-medium">
                <span>Price in INR</span>
                <input type="number" min="1" className={ui.field} {...register('price')} />
                <span className="text-xs text-muted">
                  Preview: {formatMoney(Number(watchedValues.price) || 0)}
                  {watchedValues.listingType === 'rent' ? ' / month' : ''}
                </span>
                {errors.price && <span className="text-xs text-red-700">{errors.price.message}</span>}
              </label>

              <label className="grid gap-1.5 font-medium">
                <span>Maintenance charge in INR (optional)</span>
                <input type="number" min="0" className={ui.field} {...register('maintenance')} />
              </label>

              <label className="flex min-h-11 items-center gap-2 sm:col-span-2">
                <input type="checkbox" {...register('negotiable')} />
                Price is negotiable
              </label>
            </div>
          )}

          {step === 4 && (
            <>
              <label
                className={`grid min-h-36 cursor-pointer justify-items-center gap-2 rounded-lg border border-dashed border-forest p-6 text-center text-forest transition ${
                  dragActive ? 'bg-[#e4f1e8]' : 'bg-ivory'
                }`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragActive(false)
                  handleAddFiles(e.dataTransfer.files)
                }}
              >
                <ImageIcon className="size-7" />
                <span className="font-medium">Drop property photos or choose files</span>
                <span className="text-xs text-muted">
                  Up to 4 images ({totalImages}/4 added) · JPEG, PNG, or WebP under 5 MB
                </span>
                <input
                  className="max-w-full text-sm"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    handleAddFiles(e.target.files)
                    e.target.value = ''
                  }}
                />
              </label>

              {uploadError && (
                <p role="alert" className="text-sm text-red-800">
                  {uploadError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {existingImages.map((img, i) => (
                  <div key={img.url} className="space-y-1">
                    <Photo src={img.url} alt={`Existing photo ${i + 1}`} className="aspect-video rounded" />
                    <button
                      type="button"
                      className="min-h-9 text-xs text-red-800 underline"
                      onClick={() => setExistingImages((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {newFiles.map((item, i) => (
                  <div key={item.preview} className="space-y-1">
                    <Photo src={item.preview} alt={`New upload ${i + 1}`} className="aspect-video rounded" />
                    <button
                      type="button"
                      className="min-h-9 text-xs text-red-800 underline"
                      onClick={() => {
                        URL.revokeObjectURL(item.preview)
                        setNewFiles((prev) => prev.filter((_, idx) => idx !== i))
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 5 && (
            <div className="grid items-start gap-5 lg:grid-cols-2">
              <div className="overflow-hidden rounded-lg border border-line">
                <Photo src={previewCover} alt={watchedValues.title} className="aspect-video" />
                <div className="space-y-2 p-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {watchedValues.propertyType} · For {watchedValues.listingType === 'rent' ? 'rent' : 'sale'}
                  </span>
                  <h3 className="font-editorial text-2xl text-forest">{watchedValues.title}</h3>
                  <p className="font-medium text-forest">
                    {watchedValues.locality}, {watchedValues.city} ·{' '}
                    {formatMoney(Number(watchedValues.price) || 0)}
                    {watchedValues.listingType === 'rent' ? ' / mo' : ''}
                  </p>
                  <p className="text-sm text-muted">
                    {watchedValues.bedrooms} Beds · {watchedValues.bathrooms} Baths · {watchedValues.area} sq. ft.
                  </p>
                  <p className="text-sm leading-6 text-muted">{watchedValues.description}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-editorial text-xl text-forest">Edit a section</h3>
                {STEPS.slice(0, 5).map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    className="block min-h-10 text-forest underline"
                    onClick={() => setStep(i)}
                  >
                    Edit {label.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-4">
            {step > 0 ? (
              <button
                type="button"
                className={ui.secondary}
                disabled={submitting}
                onClick={() => {
                  setStep((s) => s - 1)
                  setUploadError('')
                }}
              >
                Back
              </button>
            ) : (
              <Link to="/dashboard" className={ui.secondary}>
                Cancel
              </Link>
            )}

            {step < 5 ? (
              <button type="button" className={ui.primary} onClick={() => void goNext()}>
                Continue
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <button type="submit" className={ui.primary} disabled={submitting}>
                {submitting ? 'Publishing…' : isEditing ? 'Save Changes' : 'Publish Property'}
                <ArrowRight className="size-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export default ListingFormPage
