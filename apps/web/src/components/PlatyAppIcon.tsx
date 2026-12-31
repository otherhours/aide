// The production icon for platy, regardless of build channel.
import appIconUrl from "../../../../assets/prod/platy-dark-web-apple-touch-180.png";

export function PlatyAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
