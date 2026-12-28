import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shape = z.looseObject({
  adminPassword: z.string().optional().catch(undefined),
  libraryPath: z.string().nullable().catch(null),
  // The shared volume holding the library, by its stable id, and the folder
  // on it; null keeps the library elsewhere.
  sharedVolumeId: z.string().nullable().catch(null),
  sharedVolumeSubpath: z.string().catch('Calibre Library'),
})

export const defaultStore = shape.parse({})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.config, subpath: 'store.json' },
  shape,
)
