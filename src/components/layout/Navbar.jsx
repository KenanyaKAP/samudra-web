import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box, ButtonBase, Drawer, Typography, useMediaQuery, useTheme } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { useLocation } from "react-router-dom";
import { useNavigation } from "../../hooks/useNavigation";
import { useSection } from "../../hooks/useSiteData";
import { block, fluid, WIDE } from "../../utils/design";
import { linkPathname, resolveLink } from "../../utils/links";
import SearchOverlay from "./SearchOverlay";

/** Three bars that fold into an ×. */
function Hamburger({ open }) {
  return (
    <Box sx={{ position: "relative", width: 26, height: 18 }}>
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            position: "absolute",
            left: 0,
            width: "100%",
            height: 2,
            bgcolor: "common.white",
            top: open ? 8 : i * 8,
            opacity: open && i === 1 ? 0 : 1,
            transform: open ? `rotate(${i === 0 ? 45 : i === 2 ? -45 : 0}deg)` : "none",
            transition: "transform .25s ease, top .25s ease, opacity .2s ease",
          }}
        />
      ))}
    </Box>
  );
}

// Frosted glass, as on iOS: what scrolls behind the bar is blurred and its
// colours boosted, under a dark tint, with a sheen from the top-left.
// Browsers without backdrop-filter keep the plain translucent bar.
const GLASS = {
  // Over white the tint alone sets the contrast of the white labels: 0.48
  // keeps it at least as high as the old flat bar.
  bgcolor: "rgba(24, 22, 22, 0.48)",
  backgroundImage: "linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 40%, rgba(255,255,255,0) 100%)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  boxShadow: "0 1px 2px rgba(0,0,0,0.12), 0 8px 24px rgba(0,0,0,0.14)",
  "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))": {
    bgcolor: "brand.nav",
    backgroundImage: "none",
  },
};

function isActive(pathname, link) {
  if (!link.spa) return false;
  const path = linkPathname(link.href);
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(path + "/");
}

// Read by screen readers after the label of a link that opens a new tab.
const NEW_TAB_NOTE = {
  position: "absolute",
  // Strings: in sx a bare 1 would mean 100%.
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
};

// Least room kept between the logo and the first menu item.
const LOGO_GAP = 24;

/**
 * Floating navigation bar (New Design.pdf): a frosted-glass bar 96 px tall,
 * 47 px from the top at 1920, as wide as the page content. The current page
 * is a red tab the full height of the bar; each item is as wide as its
 * label. Below the lg breakpoint, or when the items the editor entered do
 * not fit in the bar, it collapses into a full-screen menu.
 *
 * A nav item's path may be a page of the site ("/about") or a link to
 * another website ("https://…"); it opens in a new tab when the item's
 * "Open in new tab" box is ticked.
 */
function Navbar() {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("lg"));
  const { pathname } = useLocation();
  const { navigateWithFade } = useNavigation();
  const { logo, nav = [] } = useSection("global");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const barRef = useRef(null);
  const logoRef = useRef(null);
  const itemsRef = useRef(null);
  const searchRef = useRef(null);

  const links = nav.map((item) => ({ item, link: resolveLink(item.path, item.openInNewTab) }));
  const collapsed = compact || overflow;

  // Items are as wide as their labels, and editors may add any number of
  // them: when they no longer fit beside the logo, use the menu instead. The
  // row is still laid out (hidden) while collapsed, so it can be measured.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const items = itemsRef.current;
    if (compact || !bar || !items) return undefined;
    const measure = () => {
      const style = getComputedStyle(bar);
      const room =
        bar.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) -
        (logoRef.current?.offsetWidth ?? 0) -
        (searchRef.current?.offsetWidth ?? 0) -
        LOGO_GAP;
      const needed = [...items.children].reduce((sum, el) => sum + el.offsetWidth, 0);
      setOverflow(needed > room);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    observer.observe(items);
    return () => observer.disconnect();
  }, [compact]);

  // Leaving the collapsed layout (rotating a tablet) must not strand the menu.
  useEffect(() => {
    if (!collapsed) setMenuOpen(false);
  }, [collapsed]);

  const go = (path) => {
    setMenuOpen(false);
    navigateWithFade(path);
  };

  /** Props of an <a> for a nav item: pages of the site open with the fade. */
  const linkProps = (link) => ({
    href: link.href,
    ...(link.newTab && { target: "_blank", rel: "noopener noreferrer" }),
    onClick: (e) => {
      if (!link.spa || link.newTab || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        setMenuOpen(false);
        return;
      }
      e.preventDefault();
      go(link.href);
    },
  });

  const label = (item, link) => (
    <>
      {item.label}
      {link.newTab && (
        <Box component="span" sx={NEW_TAB_NOTE}>
          {" "}
          (opens in a new tab)
        </Box>
      )}
    </>
  );

  const openSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
  };

  return (
    <>
      <Box
        component="header"
        sx={{
          position: "fixed",
          top: { xs: 12, lg: fluid(47, 24) },
          left: 0,
          right: 0,
          zIndex: theme.zIndex.appBar,
          pointerEvents: "none",
        }}
      >
        <Box
          ref={barRef}
          component="nav"
          aria-label="Main"
          sx={{
            ...block(WIDE),
            position: "relative",
            pointerEvents: "auto",
            height: { xs: 64, lg: fluid(96, 72) },
            ...GLASS,
            borderBottomLeftRadius: { xs: 18, lg: fluid(30, 20) },
            display: "flex",
            alignItems: "stretch",
            pl: { xs: 2.5, lg: fluid(88, 32) },
            pr: { xs: 1.5, lg: fluid(78, 24) },
          }}
        >
          <ButtonBase
            ref={logoRef}
            onClick={() => go("/")}
            aria-label="Samudra — Home"
            sx={{ alignSelf: "center", flexShrink: 0, mr: "auto", "&:hover": { opacity: 0.85 } }}
          >
            <Box
              component="img"
              src={logo}
              alt="Samudra"
              sx={{ height: { xs: 30, lg: fluid(43, 30) }, width: "auto", display: "block" }}
            />
          </ButtonBase>

          {!compact && (
            <Box
              ref={itemsRef}
              aria-hidden={overflow || undefined}
              sx={{
                display: "flex",
                alignItems: "stretch",
                flexShrink: 0,
                // Collapsed: kept out of sight and out of the way, but laid
                // out at its full width so the bar can tell when it fits again.
                ...(overflow && {
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: 0,
                  visibility: "hidden",
                  pointerEvents: "none",
                }),
              }}
            >
              {links.map(({ item, link }, i) => {
                const active = isActive(pathname, link);
                return (
                  <ButtonBase
                    key={`${i}-${item.label}`}
                    {...linkProps(link)}
                    tabIndex={overflow ? -1 : undefined}
                    aria-current={active ? "page" : undefined}
                    sx={{
                      flexShrink: 0,
                      px: fluid(28, 14),
                      bgcolor: active ? "primary.main" : "transparent",
                      borderBottomLeftRadius: active ? fluid(14, 10) : 0,
                      color: "common.white",
                      transition: "color .2s ease",
                      "&:hover": { color: active ? "common.white" : "primary.main" },
                    }}
                  >
                    <Typography
                      component="span"
                      sx={{
                        fontSize: fluid(16, 13),
                        fontWeight: 600,
                        textTransform: "uppercase",
                        whiteSpace: "nowrap",
                        lineHeight: 1,
                      }}
                    >
                      {label(item, link)}
                    </Typography>
                  </ButtonBase>
                );
              })}
            </Box>
          )}

          <ButtonBase
            ref={searchRef}
            onClick={openSearch}
            aria-label="Search"
            sx={{
              flexShrink: 0,
              width: { xs: 48, lg: fluid(70, 52) },
              color: "common.white",
              "&:hover": { color: "primary.main" },
            }}
          >
            <SearchIcon sx={{ fontSize: { xs: 26, lg: fluid(26, 22) } }} />
          </ButtonBase>

          {collapsed && (
            <ButtonBase
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              sx={{ flexShrink: 0, width: 48 }}
            >
              <Hamburger open={menuOpen} />
            </ButtonBase>
          )}
        </Box>
      </Box>

      {/* Collapsed layout: full-screen menu under the bar */}
      <Drawer
        anchor="top"
        open={collapsed && menuOpen}
        onClose={() => setMenuOpen(false)}
        // Under the bar, which stays clickable to close the menu again.
        sx={{ zIndex: theme.zIndex.appBar - 1 }}
        ModalProps={{ disableEnforceFocus: true }}
        slotProps={{
          paper: {
            sx: {
              height: "100dvh",
              bgcolor: "brand.page",
              backgroundImage: "none",
              // Clear of the bar, which is taller and lower on wide screens.
              pt: { xs: 14, lg: `calc(${fluid(47, 24)} + ${fluid(96, 72)} + 32px)` },
              px: { xs: 3, sm: 6 },
            },
          },
        }}
      >
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {links.map(({ item, link }, i) => {
            const active = isActive(pathname, link);
            return (
              <Box component="li" key={`${i}-${item.label}`}>
                <ButtonBase
                  {...linkProps(link)}
                  aria-current={active ? "page" : undefined}
                  sx={{
                    width: "100%",
                    justifyContent: "flex-start",
                    py: 1.6,
                    borderBottom: "1px solid rgba(255,255,255,0.12)",
                    color: active ? "primary.main" : "common.white",
                  }}
                >
                  <Typography
                    component="span"
                    sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: active ? 700 : 600, textTransform: "uppercase" }}
                  >
                    {label(item, link)}
                  </Typography>
                </ButtonBase>
              </Box>
            );
          })}
        </Box>
      </Drawer>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export default Navbar;
