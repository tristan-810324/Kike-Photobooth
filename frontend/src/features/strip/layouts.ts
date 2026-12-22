// Generated from public/images/Kike_Choose_Frame_Assets/layout_geometry.json.
// Slots are fractions of the paper (0 to 1), so one definition works at any size.

export type PhotoLayoutId =
  | '3-photo-strip'
  | '4-photo-strip'
  | '6-photo-grid'
  | 'portrait'
  | 'double-photo'
  | 'triple-collage'
  | '4-photo-grid'
  | 'landscape'

export type LayoutCategory = 'strip' | 'portrait' | 'landscape' | 'collage'

export interface PhotoLayout {
  id: PhotoLayoutId
  label: string
  category: LayoutCategory
  photos: number
  paper: { width: number; height: number }
  slots: { x: number; y: number; width: number; height: number }[]
  poster: string // static preview on the layout picker
}

export const PHOTO_LAYOUTS: PhotoLayout[] = [
  {
    id: '3-photo-strip',
    label: '3-photo strip',
    category: 'strip',
    photos: 3,
    paper: { width: 224, height: 450 },
    slots: [
      { x: 0.0625, y: 0.03111111111111111, width: 0.875, height: 0.29777777777777775 },
      { x: 0.0625, y: 0.3511111111111111, width: 0.875, height: 0.29777777777777775 },
      { x: 0.0625, y: 0.6711111111111111, width: 0.875, height: 0.29777777777777775 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_3_Photo_Strip_Poster.webp',
  },
  {
    id: '4-photo-strip',
    label: '4-photo strip',
    category: 'strip',
    photos: 4,
    paper: { width: 184, height: 450 },
    slots: [
      { x: 0.06521739130434782, y: 0.02666666666666667, width: 0.8695652173913043, height: 0.22 },
      { x: 0.06521739130434782, y: 0.26666666666666666, width: 0.8695652173913043, height: 0.22 },
      { x: 0.06521739130434782, y: 0.5066666666666667, width: 0.8695652173913043, height: 0.22 },
      { x: 0.06521739130434782, y: 0.7466666666666667, width: 0.8695652173913043, height: 0.22 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_4_Photo_Strip_Poster.webp',
  },
  {
    id: '6-photo-grid',
    label: '6-photo grid',
    category: 'collage',
    photos: 6,
    paper: { width: 340, height: 450 },
    slots: [
      { x: 0.038, y: 0.029, width: 0.447, height: 0.3 },
      { x: 0.515, y: 0.029, width: 0.444, height: 0.3 },
      { x: 0.038, y: 0.349, width: 0.447, height: 0.3 },
      { x: 0.515, y: 0.349, width: 0.444, height: 0.3 },
      { x: 0.038, y: 0.671, width: 0.447, height: 0.298 },
      { x: 0.515, y: 0.671, width: 0.444, height: 0.298 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_6_Photo_Grid_Poster.webp',
  },
  {
    id: 'portrait',
    label: 'Portrait',
    category: 'portrait',
    photos: 1,
    paper: { width: 310, height: 450 },
    slots: [
      { x: 0.05161290322580645, y: 0.035555555555555556, width: 0.896774193548387, height: 0.9288888888888889 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_Portrait_Poster.webp',
  },
  {
    id: 'double-photo',
    label: 'Double photo',
    category: 'landscape',
    photos: 2,
    paper: { width: 505, height: 286 },
    slots: [
      { x: 0.0297029702970297, y: 0.05244755244755245, width: 0.4594059405940594, height: 0.8951048951048951 },
      { x: 0.5108910891089109, y: 0.05244755244755245, width: 0.4594059405940594, height: 0.8951048951048951 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_Double_Photo_Poster.webp',
  },
  {
    id: 'triple-collage',
    label: 'Triple collage',
    category: 'collage',
    photos: 3,
    paper: { width: 505, height: 326 },
    slots: [
      { x: 0.0297029702970297, y: 0.046012269938650305, width: 0.4534653465346535, height: 0.9079754601226994 },
      { x: 0.504950495049505, y: 0.046012269938650305, width: 0.46534653465346537, height: 0.4386503067484663 },
      { x: 0.504950495049505, y: 0.5153374233128835, width: 0.46534653465346537, height: 0.4386503067484663 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_Triple_Collage_Poster.webp',
  },
  {
    id: '4-photo-grid',
    label: '4-photo grid',
    category: 'collage',
    photos: 4,
    paper: { width: 490, height: 326 },
    slots: [
      { x: 0.030612244897959183, y: 0.046012269938650305, width: 0.45918367346938777, height: 0.4386503067484663 },
      { x: 0.5102040816326531, y: 0.046012269938650305, width: 0.45918367346938777, height: 0.4386503067484663 },
      { x: 0.030612244897959183, y: 0.5153374233128835, width: 0.45918367346938777, height: 0.4386503067484663 },
      { x: 0.5102040816326531, y: 0.5153374233128835, width: 0.45918367346938777, height: 0.4386503067484663 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_4_Photo_Grid_Poster.webp',
  },
  {
    id: 'landscape',
    label: 'Landscape',
    category: 'landscape',
    photos: 1,
    paper: { width: 505, height: 306 },
    slots: [
      { x: 0.031683168316831684, y: 0.05228758169934641, width: 0.9366336633663367, height: 0.8954248366013072 },
    ],
    poster: '/images/Kike_Choose_Frame_Assets/Layout_Landscape_Poster.webp',
  },
]

export const photoLayoutById = (id: string): PhotoLayout | undefined =>
  PHOTO_LAYOUTS.find((l) => l.id === id)

// Hugis ng camera (width / height) ayon sa papel ng layout: naka-portrait na papel = portrait na camera,
// kung hindi, landscape. Ito ang sinusunod ng tabs sa picker (Portrait / Landscape).
export function cameraAspect(layout: PhotoLayout | undefined): number {
  if (!layout) return 16 / 9
  return layout.paper.width < layout.paper.height ? 3 / 4 : 16 / 9
}
