export type Tool = "select" | "pen" | "pencil" | "marker" | "eraser" | "hand" | "rectangle" | "circle" | "triangle" | "line" | "text" | "arrow" | "sticky" | "frame" | "pentool" | "lasso" | "fill" | "bucket" | "bezier"

export type EraserStyle = "point" | "stroke" | "area" | "precision" | "pixel" | "hardMask" | "softMask"
export type BrushStyle = "solid" | "textured" | "airbrush" | "calligraphy"
export type ProjectStatus = "active" | "pending" | "archived"

export interface Point {
    x: number
    y: number
}

export interface Path {
    id: string
    type: "path" | "rectangle" | "circle" | "triangle" | "line" | "text" | "arrow" | "sticky" | "frame" | "bezier" | "image" | "icon" | "document"
    points: Point[]
    color: string
    strokeWidth: number
    opacity: number
    width?: number
    height?: number
    text?: string
    fontSize?: number
    fill?: string
    closed?: boolean
    src?: string
    iconName?: string
    clipPath?: string
    originalId?: string
    rotation?: number
    scaleX?: number
    scaleY?: number
    groupId?: string
    blendMode?: "normal" | "multiply" | "screen" | "overlay"
    cornerRadius?: number
    bezierHandles?: { cp1?: Point; cp2?: Point }[]
    fileSrc?: string
    fileName?: string
    fileType?: string
    attachedPaths?: Path[]
    frameTitle?: string
    startBindingId?: string
    endBindingId?: string
    startOffset?: Point
    endOffset?: Point
}

export interface Layer {
    id: string
    name: string
    visible: boolean
    locked: boolean
    opacity: number
    paths: string[]
}

export interface Project {
    id: string
    title: string
    lastModified: number
    lastOpened?: number
    pinned?: boolean
    deleted?: boolean
    folderId: string | null
    status: ProjectStatus
    paths: Path[]
    layers: Layer[]
    documentId?: string | null
    documentType?: 'pdf' | 'docx' | 'pptx' | null
    documentName?: string | null
    totalPages?: number
    pagePaths?: Record<number, Path[]>
    isSplitView?: boolean
    splitRatio?: number
}

// For slice circular dependency resolution, we treat CanvasState as 'any' in the slices context
// or we can define a Partial here.
// In the future, we should probably infer this.
export type CanvasState = any
