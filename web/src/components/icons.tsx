import type { ComponentType, SVGProps } from "react"

/**
 * The site's own icons: one pen, straight ends and square corners, like a floor plan.
 * Only for controls. A page never uses an icon as decoration.
 */
type IconProps = SVGProps<SVGSVGElement>
export type Icon = ComponentType<IconProps>

function icon(path: string, fill?: string): Icon {
  return function DrawnIcon(props: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
        aria-hidden={props["aria-label"] ? undefined : true}
        focusable="false"
        {...props}
      >
        <path d={path} />
        {fill ? <path d={fill} fill="currentColor" stroke="none" /> : null}
      </svg>
    )
  }
}

export const ArrowLeftIcon = icon("M20 12H5M11 5l-7 7 7 7")
export const CheckIcon = icon("M5 12.5l4.5 4.5L19 7")
export const ChevronDownIcon = icon("M6 9.5l6 6 6-6")
export const ChevronUpIcon = icon("M6 14.5l6-6 6 6")
export const ChevronLeftIcon = icon("M14.5 6l-6 6 6 6")
export const ChevronRightIcon = icon("M9.5 6l6 6-6 6")
export const ChevronsUpDownIcon = icon("M8 9l4-4 4 4M8 15l4 4 4-4")
export const XIcon = icon("M6 6l12 12M18 6L6 18")
export const PlusIcon = icon("M12 5v14M5 12h14")
export const MinusIcon = icon("M5 12h14")
export const MenuIcon = icon("M4 7h16M4 12h16M4 17h16")
export const MoreHorizontalIcon = icon("", "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z")
export const SearchIcon = icon("M4 10.5a6.5 6.5 0 1013 0 6.5 6.5 0 10-13 0M15.5 15.5L20 20")
export const SearchXIcon = icon("M4 10.5a6.5 6.5 0 1013 0 6.5 6.5 0 10-13 0M15.5 15.5L20 20M8.5 8.5l4 4M12.5 8.5l-4 4")
export const SlidersHorizontalIcon = icon("M4 8h8M18 8h2M4 16h2M12 16h8M12 5h6v6h-6zM6 13h6v6H6z")
export const RotateCcwIcon = icon("M4.5 4.5v5h5M5 9.5A8 8 0 114 14")
export const RotateCwIcon = icon("M19.5 4.5v5h-5M19 9.5A8 8 0 1020 14")
export const RefreshCwIcon = icon("M19.5 4v5h-5M4.5 20v-5h5M5 9a7.5 7.5 0 0113.5-1M19 15a7.5 7.5 0 01-13.5 1")
export const Loader2Icon = icon("M12 4a8 8 0 018 8")
export const ExternalLinkIcon = icon("M13 5h6v6M18.5 5.5L11 13M10 6H5v13h13v-5")
export const DownloadIcon = icon("M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14")
export const UploadIcon = icon("M12 16V5M7.5 9L12 4.5l4.5 4.5M5 20h14")
export const PrinterIcon = icon("M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z")
export const LinkIcon = icon("M10 14l4-4M8.5 10.5L5.8 13.2a3.5 3.5 0 005 5l2.7-2.7M15.5 13.5l2.7-2.7a3.5 3.5 0 00-5-5L10.5 8.5")
export const BookmarkIcon = icon("M6 4h12v16l-6-4.5L6 20z")
export const BookmarkPlusIcon = icon("M6 4h12v16l-6-4.5L6 20zM12 7.5v5M9.5 10h5")
export const Trash2Icon = icon("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13")
export const PencilIcon = icon("M5 19l1-4L16 5l3 3L9 18z")
export const PhoneIcon = icon("M5 4h4l1.5 4.5L8 10.5a12 12 0 005.5 5.5l2-2.5L20 15v4c0 .6-.4 1-1 1C11 20 4 13 4 5c0-.6.4-1 1-1z")
export const MessageCircleIcon = icon("M4 5h16v12h-9l-4 3.5V17H4z")
export const UserRoundIcon = icon("M8 8a4 4 0 108 0 4 4 0 10-8 0M4.5 20c.5-4 3.5-6 7.5-6s7 2 7.5 6")
export const LogOutIcon = icon("M11 4H5v16h6M10 12h9M15.5 8l4 4-4 4")
export const EyeIcon = icon("M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6z", "M12 9.3a2.7 2.7 0 110 5.4 2.7 2.7 0 010-5.4z")
export const EyeOffIcon = icon("M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6zM5 19L19 5")
export const MapIcon = icon("M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14")
export const MapPinIcon = icon(
  "M12 21c-4.5-5-6.5-8.3-6.5-11a6.5 6.5 0 0113 0c0 2.7-2 6-6.5 11z",
  "M12 7.7a2.3 2.3 0 110 4.6 2.3 2.3 0 010-4.6z"
)
export const LocateFixedIcon = icon("M6 12a6 6 0 1012 0 6 6 0 10-12 0M12 3v3M12 18v3M3 12h3M18 12h3", "M10.5 10.5h3v3h-3z")
export const MaximizeIcon = icon("M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5")
export const BoxIcon = icon("M12 3.5l8 4v9l-8 4-8-4v-9zM4 7.5l8 4 8-4M12 11.5v9")
export const InfoIcon = icon("M4 12a8 8 0 1016 0 8 8 0 10-16 0M12 11.5V16", "M11 7h2v2h-2z")
export const CircleAlertIcon = icon("M4 12a8 8 0 1016 0 8 8 0 10-16 0M12 8v4.5", "M11 15h2v2h-2z")
export const CircleCheckIcon = icon("M4 12a8 8 0 1016 0 8 8 0 10-16 0M8.5 12.5l2.5 2.5 4.5-5")
export const TriangleAlertIcon = icon("M12 4.5L21 20H3zM12 10.5V14", "M11 15.8h2v2h-2z")
export const OctagonXIcon = icon("M8.5 4h7L20 8.5v7L15.5 20h-7L4 15.5v-7zM9.5 9.5l5 5M14.5 9.5l-5 5")
export const CircleXIcon = icon("M4 12a8 8 0 1016 0 8 8 0 10-16 0M9.5 9.5l5 5M14.5 9.5l-5 5")
export const CircleQuestionMarkIcon = icon(
  "M4 12a8 8 0 1016 0 8 8 0 10-16 0M9.5 10a2.5 2.5 0 113.5 2.3c-.7.4-1 .7-1 1.7",
  "M11 15.8h2v2h-2z"
)
export const SunIcon = icon(
  "M8 12a4 4 0 108 0 4 4 0 10-8 0M12 3v2M12 19v2M3 12h2M19 12h2M5.5 5.5l1.5 1.5M17 17l1.5 1.5M5.5 18.5L7 17M17 7l1.5-1.5"
)
export const MoonIcon = icon("M19 14.5A8 8 0 119.5 5a6.5 6.5 0 009.5 9.5z")
