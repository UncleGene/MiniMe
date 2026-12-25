Rails.application.routes.draw do
  resources :items, only: %i[index show update] do
    member { post :reserve }
  end
  root "items#index"
end
