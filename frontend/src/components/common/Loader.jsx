const Loader = ({ text = "Loading..." }) => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <div className="text-center">
      <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gokart-orange border-t-transparent" />
      <p className="mt-4 text-slate-300">{text}</p>
    </div>
  </div>
);

export default Loader;

