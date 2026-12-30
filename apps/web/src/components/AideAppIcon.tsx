// The production icon for aide, regardless of build channel.
import appIconUrl from "../../../../assets/prod/aide-dark-web-apple-touch-180.png";

export function AideAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
