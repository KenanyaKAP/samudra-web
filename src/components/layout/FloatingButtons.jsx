import { useLayoutEffect, useRef, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { useSection } from "../../hooks/useSiteData";
import { fluid } from "../../utils/design";
import { resolveLink } from "../../utils/links";

/** "+62 812-3456 7890" → "6281234567890" (the format wa.me expects). */
function waNumber(number) {
  return String(number || "").replace(/\D/g, "");
}

/** The Samudra mark, from Icon Revisi & Pengembangan Website Samudra.svg. */
function SamudraMark({ sx }) {
  return (
    <Box component="svg" viewBox="-649.4 425.9 22.4 25" fill="currentColor" aria-hidden="true" sx={sx}>
      <path d="M-649.4,450.9v-3h7.8c0.7,0,1.3-0.6,1.3-1.3s-0.6-1.3-1.3-1.3h-4.5c-2.1,0-3.7-1.7-3.7-3.7v-1.2c0-2.1,1.7-3.7,3.7-3.7h8.4v3h-7.8c-0.7,0-1.3,0.6-1.3,1.3c0,0.7,0.6,1.3,1.3,1.3h4.5c2.1,0,3.7,1.7,3.7,3.7v1.2c0,2.1-1.7,3.7-3.7,3.7H-649.4z" />
      <path d="M-627,436.6v7.7h-6.3c-0.8,0-1.5-0.7-1.5-1.5v-6.3H-627z" />
      <path d="M-627,425.9v7.7h-6.3c-0.8,0-1.5-0.7-1.5-1.5v-6.3H-627z" />
      <path d="M-637.7,425.9v7.7h-6.3c-0.8,0-1.5-0.7-1.5-1.5v-6.3H-637.7z" />
    </Box>
  );
}

/** Thin chevron, pointing left when `left` is set and right otherwise. */
function Chevron({ left }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 10 16"
      aria-hidden="true"
      sx={{
        width: { xs: 10, md: fluid(12, 10) },
        transform: left ? "rotate(180deg)" : "none",
        transition: "transform .3s ease",
      }}
    >
      <path d="M2 1.5 8.5 8 2 14.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </Box>
  );
}

const HEIGHT = { xs: 60, md: fluid(80, 62) };
const CHEVRON_WIDTH = { xs: 38, md: fluid(46, 38) };
const ITEM_WIDTH = { xs: 54, md: fluid(68, 54) };

const STORAGE_KEY = "samudra:floating-buttons";
/** How far a press must travel before it is a drag, so taps still click. */
const DRAG_THRESHOLD = 6;
/** The highest the tab can go: this far below the navbar. */
const NAV_GAP = 16;
/** The lowest it can go: this far above the bottom of the screen. */
const BOTTOM_GAP = 16;
/** Nearer than this to the navbar, the hover labels open below the tab. */
const LABEL_ROOM = 48;
const SNAP = "transform .4s cubic-bezier(.2, .8, .2, 1), box-shadow .2s ease";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Bottom edge of the fixed navbar: the ceiling for the tab. */
function navBottom() {
  const nav = document.querySelector("header nav");
  return nav ? nav.getBoundingClientRect().bottom : 0;
}

/** Where the tab rests at `top` on `side`, kept between the navbar and the bottom of the screen. */
function settle(side, top, height) {
  const min = navBottom() + NAV_GAP;
  const y = clamp(top, min, Math.max(min, window.innerHeight - height - BOTTOM_GAP));
  return { side, top: y, labelBelow: y - navBottom() < LABEL_ROOM };
}

/** The last spot it was dropped, or null for the default (bottom right). */
function loadPlacement() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if ((saved?.side === "left" || saved?.side === "right") && Number.isFinite(saved.top)) {
      return { side: saved.side, top: saved.top, labelBelow: false };
    }
  } catch {
    // Storage blocked or garbled: start from the default.
  }
  return { side: "right", top: null, labelBelow: false };
}

/**
 * Red tab on the right edge of every page, bottom right
 * (Icon Revisi & Pengembangan Website Samudra.svg). The chevron steps
 * through: WhatsApp only (the start) → WhatsApp and Design Center → nothing
 * but the chevron → WhatsApp only again. A button shows once its field
 * under Site Content → WhatsApp & Design Center (Whatsapp → Number, Design
 * Center → Link) is filled in.
 *
 * The tab can be dragged anywhere between the navbar and the bottom of the
 * screen. On release it slides to the left or right edge, whichever half
 * the pointer is in, and mirrors itself there. The spot is remembered.
 */
function FloatingButtons() {
  const { whatsapp = {}, designCenter = {} } = useSection("global");
  const [step, setStep] = useState(0);
  const [placement, setPlacement] = useState(loadPlacement);
  const [dragging, setDragging] = useState(false);
  const ref = useRef(null);
  // Horizontal offset to slide in from after a drop (FLIP), and whether the
  // click that ends a drag must be swallowed.
  const flip = useRef(null);
  const suppressClick = useRef(false);

  const number = waNumber(whatsapp.number);
  const dcLink = String(designCenter.link || "").trim();
  const items = [
    number && {
      key: "whatsapp",
      label: "Direct WhatsApp",
      href: `https://wa.me/${number}${whatsapp.message ? `?text=${encodeURIComponent(whatsapp.message)}` : ""}`,
      icon: <WhatsAppIcon sx={{ fontSize: { xs: 28, md: fluid(34, 28) } }} />,
    },
    dcLink && {
      key: "designCenter",
      label: "Samudra Design Center",
      href: resolveLink(dcLink).href,
      icon: <SamudraMark sx={{ height: { xs: 23, md: fluid(28, 23) } }} />,
    },
  ].filter(Boolean);

  const hasItems = items.length > 0;

  // Keep a remembered or dropped spot inside the screen as it resizes.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const reclamp = () =>
      setPlacement((p) => {
        if (p.top == null) return p;
        const next = settle(p.side, p.top, el.offsetHeight);
        return next.top === p.top && next.labelBelow === p.labelBelow ? p : next;
      });
    reclamp();
    window.addEventListener("resize", reclamp);
    return () => window.removeEventListener("resize", reclamp);
  }, [hasItems]);

  // After a drop the tab is already docked: start it where it was let go
  // and slide it to the edge.
  useLayoutEffect(() => {
    const el = ref.current;
    const dx = flip.current;
    if (!el || dx == null) return;
    flip.current = null;
    el.style.transition = "none";
    el.style.transform = `translate3d(${dx}px, 0, 0)`;
    el.getBoundingClientRect();
    el.style.transition = SNAP;
    el.style.transform = "";
  }, [placement]);

  if (!hasItems) return null;

  const onPointerDown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const el = ref.current;
    const id = e.pointerId;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let lastX = x0;
    let start = null; // set once the press has become a drag

    const move = (ev) => {
      if (ev.pointerId !== id) return;
      lastX = ev.clientX;
      const dx = ev.clientX - x0;
      const dy = ev.clientY - y0;
      if (!start) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        // Hold it where it is on screen (it may still be sliding from the
        // last drop) and measure the docked spot the offsets start from.
        const visual = el.getBoundingClientRect();
        el.style.transition = "box-shadow .2s ease";
        el.style.transform = "";
        start = { visual, base: el.getBoundingClientRect() };
        el.setPointerCapture?.(id);
        setDragging(true);
      }
      const { visual, base } = start;
      const left = clamp(visual.left + dx, 0, document.documentElement.clientWidth - visual.width);
      const { top } = settle(placement.side, visual.top + dy, visual.height);
      el.style.transform = `translate3d(${left - base.left}px, ${top - base.top}px, 0)`;
    };

    // Once the tab moves off the spot that was pressed, the browser would
    // start dragging whatever is under that spot (often a picture) and
    // cancel the pointer.
    const noNativeDrag = (ev) => ev.preventDefault();

    const end = (ev) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("dragstart", noNativeDrag, true);
      if (!start) return;
      // The click that follows the release must not toggle or open anything.
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      });
      const now = el.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const side = lastX < width / 2 ? "left" : "right";
      flip.current = now.left - (side === "left" ? 0 : width - now.width);
      const next = settle(side, now.top, now.height);
      setDragging(false);
      setPlacement(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ side, top: next.top }));
      } catch {
        // Not remembered, but still placed.
      }
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("dragstart", noNativeDrag, true);
  };

  const onLeft = placement.side === "left";
  const radius = fluid(14, 10);

  // How many buttons each click shows: one, all, none, and round again.
  const steps = items.length > 1 ? [1, items.length, 0] : [1, 0];
  const shown = steps[step % steps.length];
  const next = steps[(step + 1) % steps.length];

  return (
    <Box
      ref={ref}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onClickCapture={(e) => {
        if (!suppressClick.current) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        // Until it is first dragged it keeps its spot from the sx below.
        ...(placement.top != null && { top: placement.top, bottom: "auto" }),
        ...(onLeft && { left: 0, right: "auto" }),
      }}
      sx={{
        position: "fixed",
        right: 0,
        bottom: { xs: 16, md: fluid(50, 20) },
        zIndex: (t) => t.zIndex.appBar - 2,
        display: "flex",
        // Mirrored on the left edge: buttons against the edge, chevron inside.
        flexDirection: onLeft ? "row-reverse" : "row",
        alignItems: "stretch",
        height: HEIGHT,
        bgcolor: "primary.main",
        color: "common.white",
        borderBottomLeftRadius: onLeft ? 0 : radius,
        borderBottomRightRadius: onLeft ? radius : 0,
        boxShadow: "0 10px 24px rgba(0, 0, 0, 0.35)",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        "&[data-dragging]": {
          boxShadow: "0 16px 36px rgba(0, 0, 0, 0.45)",
          "&, & *": { cursor: "grabbing" },
          "& .fb-label": { opacity: "0 !important" },
        },
      }}
    >
      <ButtonBase
        onClick={() => setStep((s) => s + 1)}
        aria-label={next > shown ? (shown ? "Show more contact buttons" : "Show contact buttons") : "Hide contact buttons"}
        sx={{
          width: CHEVRON_WIDTH,
          // The chevron is always on the inner side, where the rounded corner is.
          borderRadius: "inherit",
          "&:hover": { bgcolor: "rgba(0, 0, 0, 0.08)" },
        }}
      >
        {/* Points the way the tab grows when the next click shows more, back when it hides. */}
        <Chevron left={(next > shown) !== onLeft} />
      </ButtonBase>

      {items.map((item, i) => {
        const visible = i < shown;
        return (
          <Box
            key={item.key}
            inert={!visible}
            sx={{
              width: visible ? ITEM_WIDTH : 0,
              overflow: "hidden",
              transition: "width .3s ease",
            }}
          >
            <ButtonBase
              component="a"
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              draggable={false}
              disableRipple
              sx={{
                // Static, so the label is placed against the whole tab and
                // is not clipped with the sliding column.
                position: "static",
                width: ITEM_WIDTH,
                height: "100%",
                "&:hover, &:focus-visible": { bgcolor: "rgba(0, 0, 0, 0.08)" },
                "& svg": { transition: "transform .2s ease" },
                "&:hover svg, &:focus-visible svg": { transform: "scale(1.1)" },
                "&:hover .fb-label, &:focus-visible .fb-label": { opacity: 1 },
              }}
            >
              {item.icon}
              {/* White label above the button on hover (below it when the
                  navbar is in the way), aligned with the tab's outer edge. */}
              <Box
                className="fb-label"
                aria-hidden="true"
                sx={{
                  position: "absolute",
                  ...(placement.labelBelow ? { top: "calc(100% + 8px)" } : { bottom: "calc(100% + 8px)" }),
                  ...(onLeft ? { left: 0 } : { right: 0 }),
                  px: 1.25,
                  py: 0.6,
                  bgcolor: "common.white",
                  color: "#000",
                  fontSize: { xs: 13, md: fluid(16, 13) },
                  fontWeight: 300,
                  whiteSpace: "nowrap",
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                  opacity: 0,
                  pointerEvents: "none",
                  transition: "opacity .2s ease",
                }}
              >
                {item.label}
              </Box>
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
}

export default FloatingButtons;
