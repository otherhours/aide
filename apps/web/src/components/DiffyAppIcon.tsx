// The production icon for diffy, regardless of build channel.
import appIconUrl from "../../../../assets/prod/diffy-dark-web-apple-touch-180.png";

export function DiffyAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
