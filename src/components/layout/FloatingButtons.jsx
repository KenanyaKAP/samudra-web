import { useState } from "react";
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

/** Thin chevron: "<" when the next click shows more, ">" when it hides. */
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

/**
 * Red tab on the right edge of every page, bottom right
 * (Icon Revisi & Pengembangan Website Samudra.svg). The chevron steps
 * through: WhatsApp only (the start) → WhatsApp and Design Center → nothing
 * but the chevron → WhatsApp only again. A button shows once its field
 * under Site Content → WhatsApp & Design Center (Whatsapp → Number, Design
 * Center → Link) is filled in.
 */
function FloatingButtons() {
  const { whatsapp = {}, designCenter = {} } = useSection("global");
  const [step, setStep] = useState(0);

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

  if (!items.length) return null;

  // How many buttons each click shows: one, all, none, and round again.
  const steps = items.length > 1 ? [1, items.length, 0] : [1, 0];
  const shown = steps[step % steps.length];
  const next = steps[(step + 1) % steps.length];

  return (
    <Box
      sx={{
        position: "fixed",
        right: 0,
        bottom: { xs: 16, md: fluid(50, 20) },
        zIndex: (t) => t.zIndex.appBar - 2,
        display: "flex",
        alignItems: "stretch",
        height: HEIGHT,
        bgcolor: "primary.main",
        color: "common.white",
        borderBottomLeftRadius: fluid(14, 10),
        boxShadow: "0 10px 24px rgba(0, 0, 0, 0.35)",
      }}
    >
      <ButtonBase
        onClick={() => setStep((s) => s + 1)}
        aria-label={next > shown ? (shown ? "Show more contact buttons" : "Show contact buttons") : "Hide contact buttons"}
        sx={{
          width: CHEVRON_WIDTH,
          borderBottomLeftRadius: "inherit",
          "&:hover": { bgcolor: "rgba(0, 0, 0, 0.08)" },
        }}
      >
        <Chevron left={next > shown} />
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
              {/* White label above the button on hover, right-aligned with the tab. */}
              <Box
                className="fb-label"
                aria-hidden="true"
                sx={{
                  position: "absolute",
                  bottom: "calc(100% + 8px)",
                  right: 0,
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
